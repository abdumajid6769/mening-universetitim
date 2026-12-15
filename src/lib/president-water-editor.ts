import {domainAllowed,logChange} from "./cms"
import type { DatabaseSync, SQLOutputValue } from "node:sqlite";
import { editorFields, type EditorEntity, type EditorRecord, type EditorState, type ReformChoice, type SourceDependencies } from "@/types/president-editor";
import { topics } from "@/types/president-water";
import { accessPresidentDatabase } from "./president-water-db";
import { formatDate, matchesText, normalize } from "./president-water";
import { canonicalEditorUrl, metricNumber, metricUnitGroup, metricValueError, scopesForKind } from "./president-editor-fields";

function additionalUrls(value: unknown) {
  return [...new Set(string(value).split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map(officialUrl))];
}

const locations = {
  reform: ["president_reforms", "id"], document: ["president_documents", "reform_id"],
  metric: ["president_metrics", "id"], source: ["president_sources", "url"],
} as const;
type Row = Record<string, SQLOutputValue>;
type Data = Record<string, string>;
type Action = "unpublish" | "restore" | "save" | "verify" | "publish" | "archive";

export class EditorError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function string(value: unknown) { return value == null ? "" : String(value); }
function saved(row: Row) { return JSON.parse(string(row.content)) as Record<string, unknown>; }
function fields(value: Record<string, unknown>, entity: EditorEntity): Data {
  return Object.fromEntries(editorFields[entity].map(({ key }) => [key, string(value[key])]));
}

function officialUrl(input: string) {
  const canonical = canonicalEditorUrl(input);
  if (canonical) return canonical;
  throw new EditorError("Manzil to‘liq HTTPS havolasi bo‘lishi kerak.");
}

export function recordKey(entity: EditorEntity, key: unknown) {
  if (typeof key !== "string") throw new EditorError("Yozuv identifikatori kerak.");
  if (entity === "source") return officialUrl(key.trim());
  if (!/^[a-z0-9][a-z0-9-]{0,99}$/.test(key)) throw new EditorError("Identifikator uchun kichik lotin harflari, raqam va chiziqcha ishlating.");
  return key;
}

function getLive(db: DatabaseSync, entity: EditorEntity, key: string) {
  const [table, identifier] = locations[entity];
  return db.prepare(`SELECT * FROM ${table} WHERE ${identifier} = ?`).get(key);
}

function liveData(db: DatabaseSync, entity: EditorEntity, row: Row): Data {
  if (entity === "source") return fields({ ...row, checkedAt: row.checked_at }, entity);
  const data = saved(row);
  const reform = row.reform_id ? getLive(db, "reform", string(row.reform_id)) : undefined;
  return fields({
    ...data, ...data.details as object, date: row.date, region: row.region ?? reform?.region,
    sourceUrl: row.source_url ?? reform?.source_url, checkedAt: row.checked_at,
    topics: Array.isArray(data.topics) ? data.topics.join(",") : "", tags: Array.isArray(data.tags) ? data.tags.join(", ") : "",
    kind: row.kind ?? data.kind, legalStatus: row.legal_status,
    reformId: row.reform_id, yearFrom: row.year_from, yearTo: row.year_to, methodology: row.methodology, series: row.series,
    periodStart: row.period_start, periodEnd: row.period_end,
    additionalSourceUrls: entity === "reform" ? db.prepare("SELECT source_url FROM president_reform_sources WHERE reform_id = ? ORDER BY source_url").all(row.id).map((link) => link.source_url).join("\n") : undefined,
  }, entity);
}

function resolveRecord(db: DatabaseSync, entity: EditorEntity, key: string): EditorRecord | null {
  const live = getLive(db, entity, key);
  const draft = db.prepare("SELECT * FROM president_editor_drafts WHERE entity = ? AND record_key = ?").get(entity, key);
  if (!live && !draft) return null;
  const data = draft ? fields(saved(draft), entity) : liveData(db, entity, live!);
  const parent = entity === "document" ? getLive(db, "reform", key) : entity === "metric" && live?.reform_id ? getLive(db, "reform", string(live.reform_id)) : undefined;
  const state = (draft?.state ?? (live?.archived ? "archived" : "published")) as EditorState;
  const activePublication = live?.archived === 0;
  const archivable = state !== "archived" && (activePublication || state === "draft" || state === "reviewed");
  return { key, data, title: data.title || data.label || key, live: activePublication && !parent?.archived, archivable,
    date: data.date || data.published || string(parent?.date) || undefined,
    context: data.number || data.name || data.region || undefined,
    revision: Number(draft?.revision ?? 0), state };
}

export function editorRecord(entity: EditorEntity, key: string) {
  return accessPresidentDatabase((db) => resolveRecord(db, entity, key));
}

export function editorRecords(entity: EditorEntity, filters: { query: string; state: string; year: string }) {
  return accessPresidentDatabase((db) => {
    const [table, identifier] = locations[entity];
    return db.prepare(`SELECT ${identifier} AS key FROM ${table} UNION SELECT record_key FROM president_editor_drafts WHERE entity = ? ORDER BY key`)
      .all(entity).map(({ key }) => {
        const { key: id, title, state, live, revision, date, context, data } = resolveRecord(db, entity, string(key))!;
        return { key: id, title, state, live, revision, date, context, match: [title, id, context, date, date && formatDate(date), data.period].join(" ") };
      }).filter((record) => (!filters.state || record.state === filters.state) && (!filters.year || record.date?.startsWith(filters.year)) && matchesText(filters.query, record.match))
      .map(({ key, title, state, live, revision, date, context }) => ({ key, title, state, live, revision, date, context }));
  });
}

export function editorReformChoices(query: string, key?: string): ReformChoice[] {
  return accessPresidentDatabase((db) => {
    const ids = key ? [key] : db.prepare(`SELECT id FROM president_reforms
      UNION SELECT record_key FROM president_editor_drafts WHERE entity='reform'`).all().map(({ id }) => string(id));
    return ids.flatMap((id) => {
      const reform = resolveRecord(db, "reform", id);
      if (!reform || (!key && (reform.state === "archived" || !reform.date))) return [];
      const date = reform.date ?? "";
      const number = resolveRecord(db, "document", id)?.data.number || reform.data.referenceNumber || undefined;
      return [{ id, date, number, title: reform.title, region: reform.data.region, state: reform.state }];
    }).filter((item) => matchesText(query, [item.title, item.date, item.date && formatDate(item.date), item.number, item.id].join(" ")))
      .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)).slice(0, 12);
  });
}

function sourceDependencies(db: DatabaseSync, url: string): SourceDependencies {
  const items = db.prepare(`
    SELECT 'reform' AS entity, id AS key, json_extract(content,'$.title') AS title, archived=0 AS live
    FROM president_reforms r WHERE source_url=? OR EXISTS
      (SELECT 1 FROM president_reform_sources x WHERE x.reform_id=r.id AND x.source_url=?)
    UNION ALL
    SELECT 'document', d.reform_id, json_extract(d.content,'$.title'), d.archived=0 AND r.archived=0
    FROM president_documents d JOIN president_reforms r ON r.id=d.reform_id
    WHERE r.source_url=? OR json_extract(d.content,'$.currentUrl')=?
    UNION ALL
    SELECT 'metric', m.id, json_extract(m.content,'$.label'), m.archived=0 AND coalesce(r.archived,0)=0
    FROM president_metrics m LEFT JOIN president_reforms r ON r.id=m.reform_id
    WHERE coalesce(m.source_url,r.source_url)=?
    ORDER BY entity, key`).all(url, url, url, url, url).map((row): SourceDependencies["items"][number] => ({
      entity: row.entity as SourceDependencies["items"][number]["entity"], key: string(row.key), title: string(row.title), live: row.live === 1,
    }));
  const profile = !!db.prepare(`SELECT 1 FROM president_profile p WHERE p.source_url=? OR EXISTS
    (SELECT 1 FROM json_each(p.biography,'$.presidency') WHERE json_extract(value,'$.sourceUrl')=?)`).get(url, url);
  const drafts = db.prepare("SELECT entity, record_key, content FROM president_editor_drafts WHERE entity <> 'source' AND state IN ('draft','reviewed')").all();
  for (const draft of drafts) {
    const data = saved(draft);
    const entity = draft.entity as SourceDependencies["items"][number]["entity"];
    const key = string(draft.record_key);
    const matches = canonicalEditorUrl(string(data.sourceUrl ?? data.currentUrl)) === url ||
      (entity === "reform" && additionalUrls(data.additionalSourceUrls).includes(url)) ||
      (entity === "document" && (getLive(db, "reform", key)?.source_url === url ||
        db.prepare("SELECT 1 FROM president_editor_drafts WHERE entity='reform' AND record_key=? AND json_extract(content,'$.sourceUrl')=?").get(key, url)));
    if (matches && !items.some((item) => item.entity === entity && item.key === key)) items.push({ entity, key, title: string(data.title || data.label || key), live: false });
  }
  return { items, profile, hasActive: profile || items.some((item) => item.live) };
}

export function editorSourceDependencies(url: string) {
  return accessPresidentDatabase((db) => sourceDependencies(db, url));
}

function calendar(value: string, label: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new EditorError(`${label} to‘g‘ri sana bo‘lishi kerak.`);
  }
  return value;
}

function activeSource(db: DatabaseSync, url: string, cutoff: string, acceptUndated: boolean) {
  const source = getLive(db, "source", officialUrl(url));
  if (!domainAllowed(db,url)||!source || source.archived || !source.checked_at || (source.published ? string(source.published) > cutoff : !acceptUndated)) {
    throw new EditorError("Davrga mos, tekshirilgan va nashrdagi manbani tanlang.");
  }
  return string(source.url);
}

function activeReform(db: DatabaseSync, id: string) {
  const reform = getLive(db, "reform", id);
  if (!reform || reform.archived) throw new EditorError("Bog‘lash uchun nashrdagi voqeani tanlang.");
  return reform;
}

function validateDraft(db: DatabaseSync, entity: EditorEntity, key: string, data: Data) {
  const parentId = entity === "document" ? key : entity === "metric" ? data.reformId : "";
  if (parentId && !resolveRecord(db, "reform", parentId)) throw new EditorError("Bog‘langan voqea topilmadi.");
  if (entity === "reform") additionalUrls(data.additionalSourceUrls);
  for (const field of editorFields[entity]) {
    const value = data[field.key];
    if (value && field.input === "url") officialUrl(value);
    if (value && field.input === "date") calendar(value, field.label);
    if (value && field.input === "number" && !/^\d{4}$/.test(value)) throw new EditorError(`${field.label} to‘rt xonali yil bo‘lishi kerak.`);
    if (value && field.options && field.input !== "topics" && !field.options.some(([option]) => option === value)) throw new EditorError(`${field.label} noto‘g‘ri.`);
  }
  if (entity === "metric") {
    if (data.classification && (["result", "reporting"].includes(data.classification) ? "result" : "target") !== data.kind) {
      throw new EditorError("Ko‘rsatkich tasnifini natija yoki maqsadga mos tanlang.");
    }
    const error = metricValueError(data.value, data.unit, data.share);
    if (error) throw new EditorError(error);
    if (data.region.length > 180) throw new EditorError("Hudud nomi 180 belgidan oshmasligi kerak.");
  }
}

function validateMetricPeriod(data: Data, previous: Row | undefined, first: number, cutoff: string, checked: string, publication: string) {
  const start = Number(data.yearFrom);
  const end = Number(data.yearTo);
  if (!scopesForKind(data.kind).includes(data.scope)) throw new EditorError("Davr turini natija yoki maqsadga mos tanlang.");
  if (!/^\d{4}$/.test(data.yearFrom) || !/^\d{4}$/.test(data.yearTo) || start < first || end < start || end > 2100 ||
    (data.kind === "result" && end > Number(cutoff.slice(0, 4)))) throw new EditorError("Boshlanish va tugash yillarini tekshiring.");
  if (data.scope === "Yillik natija" || data.scope === "Yillik reja") {
    if (start !== end) throw new EditorError("Yillik davr bitta kalendar yiliga tegishli bo‘lishi kerak.");
    data.periodStart = `${start}-01-01`;
    data.periodEnd = `${end}-12-31`;
  }
  if (data.scope === "Ko‘p yillik reja" && start === end) throw new EditorError("Ko‘p yillik reja kamida ikki yilni qamrab olishi kerak.");
  if (data.scope === "Qisman davr" && (!data.periodStart || !data.periodEnd)) throw new EditorError("Qisman davrning boshlanish va tugash sanalarini kiriting.");
  if (data.scope === "Jami qamrov") {
    if (start !== end || data.periodStart) throw new EditorError("Jami qamrov uchun bitta holat sanasini kiriting.");
    const old = previous && saved(previous);
    const unchangedLegacy = previous && previous.period_end == null && previous.year_from === start && old?.scope === data.scope && old.period === data.period;
    if (!data.periodEnd && !unchangedLegacy) throw new EditorError("Jami qamrovning holat sanasini kiriting.");
  }
  if (data.periodStart && (!calendar(data.periodStart, "Davr boshlanishi").startsWith(data.yearFrom) || !data.periodEnd || data.periodStart > data.periodEnd)) {
    throw new EditorError("Davr boshlanish sanasi ko‘rsatilgan yil va tugash sanasiga mos kelishi kerak.");
  }
  if (data.periodEnd && !calendar(data.periodEnd, "Davr tugashi").startsWith(data.yearTo)) throw new EditorError("Tugash sanasi ko‘rsatilgan yilga mos kelishi kerak.");
  if (data.scope === "Qisman davr" && data.periodStart === `${start}-01-01` && data.periodEnd === `${end}-12-31` && start === end) {
    throw new EditorError("To‘liq kalendar yilini yillik natija sifatida kiriting.");
  }
  if (data.kind === "result" && data.periodEnd && (data.periodEnd > cutoff || data.periodEnd > checked || (publication && data.periodEnd > publication))) {
    throw new EditorError("Natija davri e’lon, tekshirish sanasi va kontent chegarasidan kech tugamasligi kerak.");
  }
}

function checkDuplicateMetric(db: DatabaseSync, key: string, data: Data) {
  const rows = db.prepare(`SELECT m.content,m.kind,m.year_from,m.year_to,m.period_start,m.period_end,coalesce(m.region,r.region) AS region,
    coalesce(m.source_url,r.source_url) AS source_url FROM president_metrics m LEFT JOIN president_reforms r ON r.id=m.reform_id
    WHERE m.id <> ? AND m.kind=? AND m.year_from=? AND m.year_to=?`).all(key, data.kind, Number(data.yearFrom), Number(data.yearTo));
  const duplicate = rows.some((row) => {
    const metric = saved(row);
    const samePeriod = row.period_end && data.periodEnd
      ? string(row.period_start) === data.periodStart && row.period_end === data.periodEnd
      : normalize(string(metric.period)) === normalize(data.period) || row.source_url === officialUrl(data.sourceUrl);
    return samePeriod && metric.scope === data.scope && normalize(string(metric.label)) === normalize(data.label) &&
      normalize(string(row.region)) === normalize(data.region) && metricUnitGroup(string(metric.unit)) === metricUnitGroup(data.unit);
  });
  if (duplicate) throw new EditorError("Shu ko‘rsatkich, hudud va davr uchun yozuv mavjud. Uni ro‘yxatdan ochib tahrirlang.", 409);
}

function validate(db: DatabaseSync, entity: EditorEntity, key: string, data: Data, today: string) {
  const profile = db.prepare("SELECT json_extract(coverage,'$.through') cutoff, json_extract(coverage,'$.from') first FROM president_profile WHERE id=1").get();
  const cutoff = string(profile?.cutoff);
  if (!cutoff) throw new EditorError("Kontent davri sozlanmagan.", 503);
  const previous = getLive(db, entity, key);
  validateDraft(db, entity, key, data);
  for (const field of editorFields[entity]) {
    const value = data[field.key];
    if (!value && !field.optional && !(entity === "source" && field.key === "published" && previous?.published === null)) throw new EditorError(`${field.label} maydonini to‘ldiring.`);
    if (value && field.options && field.input !== "topics" && !field.options.some(([option]) => option === value)) throw new EditorError(`${field.label} noto‘g‘ri.`);
  }
  if(entity==="source" && (!domainAllowed(db,key)||data.linkStatus==="broken"||(!previous&&data.linkStatus!=="ok")))throw new EditorError("Ishonchli domen va havola holatini tekshiring.");
  if(entity==="document" && !domainAllowed(db,data.currentUrl))throw new EditorError("Hujjat domeni tasdiqlanmagan.");
  if(entity==="reform"){
    for(const id of [data.cover,...split(data.attachments)].filter(Boolean)){
      const file=db.prepare("SELECT mime FROM president_media WHERE id=?").get(id)
      if(!file || (id===data.cover && file.mime!=="image/webp"))throw new EditorError("Media faylini tekshiring.")
    }
  }
  const checked = calendar(data.checkedAt, "Tekshirish sanasi");
  if (checked > today) throw new EditorError("Tekshirish sanasi kelajakda bo‘lishi mumkin emas.");
  if (entity === "source" && data.published && (calendar(data.published, "E’lon sanasi") > cutoff || data.published > checked)) {
    throw new EditorError("E’lon sanasi kontent chegarasi va tekshirish sanasidan o‘tmasligi kerak.");
  }
  if (entity === "source" && data.published && db.prepare(`SELECT 1 FROM president_metrics m
    LEFT JOIN president_reforms r ON r.id=m.reform_id WHERE coalesce(m.source_url,r.source_url)=?
    AND m.kind='result' AND m.archived=0 AND coalesce(r.archived,0)=0 AND m.period_end>?`).get(key, data.published)) {
    throw new EditorError("E’lon sanasi bog‘langan natijaning davri tugashidan oldin bo‘lishi mumkin emas.", 409);
  }
  if (entity === "reform") {
    const date = calendar(data.date, "Voqea sanasi");
    if (date < `${profile?.first}-01-01` || date > cutoff || date > checked) throw new EditorError("Voqea sanasi joriy kontent davriga mos bo‘lishi kerak.");
    const selected = split(data.topics);
    if (!selected.length || !selected.every((topic) => Object.hasOwn(topics, topic))) throw new EditorError("Voqea yo‘nalishlari noto‘g‘ri.");
    for (const url of additionalUrls(data.additionalSourceUrls)) {
      if (url === officialUrl(data.sourceUrl)) throw new EditorError("Asosiy manba manzilini qo‘shimcha manbalar ichida takrorlamang.");
      const source = getLive(db, "source", activeSource(db, url, cutoff, false));
      if (string(source?.published) > checked) throw new EditorError("Tekshirish sanasi qo‘shimcha manbaning e’lon sanasidan oldin bo‘lishi mumkin emas.");
    }
    const dependentSource = db.prepare(`SELECT 1 FROM president_documents d JOIN president_sources s ON s.url=json_extract(d.content,'$.currentUrl')
      WHERE d.reform_id=? AND d.archived=0 AND s.archived=1 UNION ALL
      SELECT 1 FROM president_metrics m JOIN president_sources s ON s.url=m.source_url WHERE m.reform_id=? AND m.archived=0 AND s.archived=1`).get(key, key);
    if (dependentSource) throw new EditorError("Bog‘langan hujjat yoki ko‘rsatkich manbasi arxivda. Avval manbani yoki bog‘lanishni yangilang.", 409);
    const dependentMetric = db.prepare("SELECT region FROM president_metrics WHERE reform_id=? AND archived=0").get(key);
    if (dependentMetric && normalize(string(dependentMetric.region ?? previous?.region)) !== normalize(data.region)) {
      throw new EditorError("Hududni o‘zgartirishdan oldin bog‘langan ko‘rsatkichni moslang yoki bog‘lanishni olib tashlang.", 409);
    }
  }
  if (entity === "document") {
    const reform = activeReform(db, key);
    if (string(reform.date) > checked) throw new EditorError("Hujjatning tekshirish sanasi voqeadan oldin bo‘lishi mumkin emas.");
    const canonical = officialUrl(data.currentUrl);
    if (getLive(db, "source", canonical)?.archived) throw new EditorError("Hujjatga bog‘langan manba arxivda.");
    if(db.prepare("SELECT 1 FROM president_config WHERE name='supplement' AND lower(json_extract(live,'$.number'))=lower(?)").get(data.number))throw new EditorError("Qo‘shimcha hujjat raqami mavjud.",409)
    const numbers = db.prepare("SELECT json_extract(content,'$.number') AS number FROM president_documents WHERE reform_id <> ?").all(key);
    if (numbers.some((row) => normalize(string(row.number)) === normalize(data.number))) throw new EditorError("Bu hujjat raqami bazada mavjud.", 409);
  }
  if (entity === "reform" || entity === "metric") {
    const url = activeSource(db, data.sourceUrl, cutoff, !!previous);
    const publication = getLive(db, "source", url)?.published;
    if (publication && string(publication) > checked) throw new EditorError("Tekshirish sanasi e’lon sanasidan oldin bo‘lishi mumkin emas.");
  }
  if (entity === "metric") {
    const publication = string(getLive(db, "source", officialUrl(data.sourceUrl))?.published);
    validateMetricPeriod(data, previous, Number(profile?.first), cutoff, checked, publication);
    if (data.series && (data.scope !== "Yillik natija" || data.kind !== "result")) throw new EditorError("Taqqoslash qatori faqat yillik natijalar uchun ishlatiladi.");
    if (data.reformId) {
      const reform = activeReform(db, data.reformId);
      if (normalize(string(reform.region)) !== normalize(data.region)) throw new EditorError("Ko‘rsatkich hududi bog‘langan voqea hududiga mos bo‘lishi kerak.");
      if (db.prepare("SELECT 1 FROM president_metrics WHERE reform_id = ? AND id <> ?").get(data.reformId, key)) throw new EditorError("Bu voqeaga boshqa ko‘rsatkich bog‘langan.", 409);
    }
    checkDuplicateMetric(db, key, data);
  }
}

function split(value: string) { return [...new Set(value.split(",").map((part) => part.trim()).filter(Boolean))]; }

function publish(db: DatabaseSync, entity: EditorEntity, key: string, data: Data) {
  switch (entity) {
    case "source":
      db.prepare(`INSERT INTO president_sources(url,name,label,published,verification,type,checked_at) VALUES (?,?,?,?,'verified',?,?)
        ON CONFLICT(url) DO UPDATE SET name=excluded.name,label=excluded.label,published=excluded.published,type=excluded.type,checked_at=excluded.checked_at,archived=0`)
        .run(key, data.name, data.label, data.published || null, data.type, data.checkedAt);
      break;
    case "reform":
      db.prepare(`INSERT INTO president_reforms(id,date,region,source_url,content,checked_at) VALUES (?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET date=excluded.date,region=excluded.region,source_url=excluded.source_url,content=excluded.content,checked_at=excluded.checked_at,archived=0`)
        .run(key, data.date, data.region, officialUrl(data.sourceUrl), JSON.stringify({ title: data.title, kind: data.kind, summary: data.summary,
          referenceNumber: data.referenceNumber || undefined, topics: split(data.topics), tags: split(data.tags),
          publishedFiles:data.cover||data.attachments?[...new Set([data.cover,...split(data.attachments)].filter(Boolean))].map(id=>{
            const row=db.prepare("SELECT metadata,mime FROM president_media WHERE id=?").get(id)!
            const {title,uz,ru,en}=JSON.parse(String(row.metadata))
            return {id,title,uz,ru,en,mime:row.mime}
          }):undefined,
          cover:data.cover||undefined,attachments:split(data.attachments).join(",")||undefined,
          details: {body:data.body||undefined,work:data.work||undefined,plan:data.plan||undefined, issue: data.issue, action: data.action, outcome: data.outcome } }), data.checkedAt);
      db.prepare("DELETE FROM president_reform_sources WHERE reform_id = ?").run(key);
      for (const url of additionalUrls(data.additionalSourceUrls)) {
        db.prepare("INSERT INTO president_reform_sources (reform_id, source_url) VALUES (?, ?)").run(key, url);
      }
      break;
    case "document":
      db.prepare(`INSERT INTO president_documents(reform_id,content,kind,legal_status,checked_at) VALUES (?,?,?,?,?)
        ON CONFLICT(reform_id) DO UPDATE SET content=excluded.content,kind=excluded.kind,legal_status=excluded.legal_status,checked_at=excluded.checked_at,archived=0`)
        .run(key, JSON.stringify({ title: data.title, number: data.number, status: data.status, currentUrl: officialUrl(data.currentUrl) }), data.kind, data.legalStatus, data.checkedAt);
      break;
    case "metric":
      db.prepare(`INSERT INTO president_metrics(id,reform_id,kind,region,source_url,content,checked_at,year_from,year_to,methodology,series,period_start,period_end) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET reform_id=excluded.reform_id,kind=excluded.kind,region=excluded.region,source_url=excluded.source_url,
        content=excluded.content,checked_at=excluded.checked_at,year_from=excluded.year_from,year_to=excluded.year_to,methodology=excluded.methodology,series=excluded.series,
        period_start=excluded.period_start,period_end=excluded.period_end,archived=0`)
        .run(key, data.reformId || null, data.kind, data.region, officialUrl(data.sourceUrl), JSON.stringify({ id: key, value: metricNumber(data.value), unit: data.unit,
          share: data.share ? metricNumber(data.share) : undefined, label: data.label, period: data.period, scope: data.scope, classification: data.classification || undefined }), data.checkedAt,
          Number(data.yearFrom), Number(data.yearTo), data.methodology, data.series || null, data.periodStart || null, data.periodEnd || null);
  }
}

function archivePublished(db: DatabaseSync, entity: EditorEntity, key: string) {
  if (entity === "source" && sourceDependencies(db, key).hasActive) throw new EditorError("Manba nashrdagi yozuvga bog‘langan. Avval bog‘lanishni o‘zgartiring.", 409);
  const [table, identifier] = locations[entity];
  db.prepare(`UPDATE ${table} SET archived=1 WHERE ${identifier}=?`).run(key);
}

export function changeEditorRecord(entity: EditorEntity, key: string, action: Action, revision: number, actor: string, input?: unknown, create = false, reason = "") {
  return accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    const old = resolveRecord(db, entity, key);
    if (action === "save" && create && old) throw new EditorError("Bu identifikator mavjud. Tahrirlash uchun yozuvni ro‘yxatdan oching.", 409);
    if ((old?.revision ?? 0) !== revision) throw new EditorError("Yozuv yangilangan. Ro‘yxatni yangilang va yozuvni qayta oching.", 409);
    if (!old && action !== "save") throw new EditorError("Yozuv topilmadi.", 404);
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    let data = old?.data ?? {};
    let state: EditorState = "draft";
    if (action === "save") {
      if (!input || typeof input !== "object" || Array.isArray(input)) throw new EditorError("Yozuv maydonlari kerak.");
      data = Object.fromEntries(editorFields[entity].map(({ key }) => {
        const value = (input as Record<string, unknown>)[key] ?? "";
        if (typeof value !== "string" || value.length > 4000) throw new EditorError("Maydon qiymati noto‘g‘ri yoki juda uzun.");
        return [key, value.trim()];
      }));
      validateDraft(db, entity, key, data);
    } else if(action==="restore"){
      if(old?.state!=="archived")throw new EditorError("Yozuv arxivda emas.")
    } else if(action==="unpublish"){
      if(!old?.live)throw new EditorError("Yozuv nashrda emas.")
      archivePublished(db,entity,key)
    } else if (action === "archive") {
      if (!old?.archivable) throw new EditorError("Yozuv allaqachon arxivda yoki arxivlashga yaroqsiz.", 409);
      if (getLive(db, entity, key)?.archived === 0) archivePublished(db, entity, key);
      state = "archived";
    } else {
      if (action === "verify" && old?.state !== "draft") throw new EditorError("Avval qoralamani saqlang.", 409);
      if (action === "publish" && old?.state !== "reviewed") throw new EditorError("Avval qoralamani tekshiring.", 409);
      validate(db, entity, key, data, today);
      if (action === "publish") publish(db, entity, key, data);
      state = action === "verify" ? "reviewed" : "published";
    }
    db.prepare(`INSERT INTO president_editor_drafts VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(entity,record_key) DO UPDATE SET content=excluded.content,state=excluded.state,revision=excluded.revision,changed_at=excluded.changed_at,changed_by=excluded.changed_by`)
      .run(entity, key, JSON.stringify(data), state, revision + 1, now, actor);
    if (action === "publish" || (["archive","unpublish"].includes(action) && old?.live)) db.prepare("UPDATE president_profile SET coverage=json_set(coverage,'$.updated',?) WHERE id=1").run(today);
    const result = resolveRecord(db, entity, key)!;
    logChange(db,entity,key,actor,action+" · "+reason,old,result)
    db.exec("COMMIT");
    return result;
  }, true);
}
