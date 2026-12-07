import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { checkedAt, expansion } from "../src/data/president-water-expansion.mjs";
import { canonicalEditorUrl, metricUnitGroup } from "../src/lib/president-editor-fields.ts";
import { presidentDatabasePath } from "../src/lib/president-water-db.ts";

const filename = presidentDatabasePath();
if (!existsSync(filename)) throw new Error("Avval npm run db:init buyrug‘ini bajaring.");
const db = new DatabaseSync(filename);
const normalize = (value) => String(value ?? "").normalize("NFKC").toLowerCase().replace(/['‘’ʻʼ‛`´]/gu, "").replace(/[‐‑‒–—]/gu, "-").trim();
const documentKey = (value) => normalize(value).replace(/[\s-]/gu, "");
const reformKey = (date, title) => `${date}/${normalize(title)}`;
const metricKey = ({ kind, region, label, yearFrom, yearTo, scope, periodStart, periodEnd, period, unit }) => JSON.stringify([
  kind, normalize(region), normalize(label), String(yearFrom), String(yearTo), scope, periodEnd ? [periodStart || "", periodEnd] : normalize(period), metricUnitGroup(unit ?? ""),
]);

try {
  db.exec("PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE");
  const profile = db.prepare("SELECT coverage FROM president_profile WHERE id=1").get();
  if (!profile || !db.prepare("SELECT 1 FROM president_migrations WHERE version=4").get()) throw new Error("Avval npm run db:init buyrug‘ini bajaring.");
  const coverage = JSON.parse(profile.coverage);
  const drafts = db.prepare("SELECT entity,record_key,content FROM president_editor_drafts").all();
  const draftKeys = new Set(drafts.map(({ entity, record_key }) => `${entity}:${record_key}`));
  const draftData = (entity) => drafts.filter((row) => row.entity === entity).map((row) => JSON.parse(row.content));
  const liveReforms = db.prepare("SELECT id,date,content FROM president_reforms").all();
  const reformIds = new Set(liveReforms.map((row) => row.id));
  const reforms = new Set([...liveReforms.map((row) => ({ ...JSON.parse(row.content), date: row.date })), ...draftData("reform")]
    .map(({ date, title }) => reformKey(date, title)));
  const documents = new Set([...db.prepare("SELECT content FROM president_documents").all().map((row) => JSON.parse(row.content)), ...draftData("document")]
    .map(({ number }) => documentKey(number)).filter(Boolean));
  const metrics = new Set([...db.prepare(`SELECT m.content,m.kind,coalesce(m.region,r.region) AS region,m.year_from AS yearFrom,m.year_to AS yearTo,
    m.period_start AS periodStart,m.period_end AS periodEnd FROM president_metrics m LEFT JOIN president_reforms r ON r.id=m.reform_id`).all()
    .map(({ content, ...row }) => ({ ...JSON.parse(content), ...row })), ...draftData("metric")].map(metricKey));
  const metricIds = new Set(db.prepare("SELECT id FROM president_metrics").all().map((row) => row.id));
  const sourceUrls = new Map([...db.prepare("SELECT url FROM president_sources").all().map((row) => row.url),
    ...drafts.filter((row) => row.entity === "source").map((row) => row.record_key)].map((url) => [canonicalEditorUrl(url), url]));
  const insert = db.prepare(`INSERT INTO president_editor_drafts (entity,record_key,content,state,revision,changed_at,changed_by)
    VALUES (?,?,?,'draft',1,?,'4-bosqich') ON CONFLICT(entity,record_key) DO NOTHING`);
  const count = { reform: 0, document: 0, metric: 0, source: 0 };
  const changedAt = new Date().toISOString();
  function stage(entity, id, data) {
    const { changes } = insert.run(entity, id, JSON.stringify({ checkedAt, ...data }), changedAt);
    count[entity] += Number(changes);
    draftKeys.add(`${entity}:${id}`);
  }

  for (const { id, reform, sources, document, metric } of expansion) {
    const signature = reformKey(reform.date, reform.title);
    const number = document && documentKey(document.number);
    if (reformIds.has(id) || draftKeys.has(`reform:${id}`) || reforms.has(signature) || (number && documents.has(number)) ||
        (document && draftKeys.has(`document:${id}`))) continue;
    if (!sources.length || reform.date < `${coverage.from}-01-01` || reform.date > coverage.through || reform.date > checkedAt) {
      throw new Error(`Voqea qamrovga mos emas (${id}).`);
    }
    const urls = sources.map(({ url, ...source }) => {
      const canonical = canonicalEditorUrl(url);
      if (!canonical || !source.published || source.published > checkedAt || source.published > coverage.through) {
        throw new Error(`Manba URLi yoki sanasi qamrovga mos emas (${id}).`);
      }
      if (!sourceUrls.has(canonical)) {
        stage("source", canonical, source);
        sourceUrls.set(canonical, canonical);
      }
      return sourceUrls.get(canonical);
    });
    const [sourceUrl, ...additional] = [...new Set(urls)];
    stage("reform", id, { ...reform, sourceUrl, additionalSourceUrls: additional.join("\n") });
    reforms.add(signature);
    if (document) {
      stage("document", id, document);
      documents.add(number);
    }
    if (metric) {
      const { id: metricId, ...fields } = metric;
      const data = { ...fields, reformId: id, region: reform.region, sourceUrl };
      const identity = metricKey(data);
      if (!metricIds.has(metricId) && !draftKeys.has(`metric:${metricId}`) && !metrics.has(identity)) {
        stage("metric", metricId, data);
        metrics.add(identity);
      }
    }
  }
  db.exec("COMMIT");
  console.log(JSON.stringify(count));
} finally {
  db.close();
}
