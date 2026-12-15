import type { DatabaseSync } from "node:sqlite";
import { accessPresidentDatabase } from "./president-water-db";
import { translationList } from "./water-translations";
import { domainAllowed, logChange, type Fields } from "./cms";
import { allowedLink, probe } from "./link-check";
import { EditorError } from "./president-water-editor";
import regions from "../../public/maps/uzbekistan/adm1-v1/regions.json";

function inventory(db: DatabaseSync) {
  const links = new Map(
    db
      .prepare("SELECT * FROM president_link_checks")
      .all()
      .map((r) => [String(r.url), { status: String(r.status), checked: String(r.checked) }]),
  );
  const reviews = new Map(
    db
      .prepare("SELECT * FROM president_quality")
      .all()
      .map((r) => [r.id, r]),
  );
  const ru = translationList(db, "ru"),
    en = translationList(db, "en");
  const source = new Map(
    db
      .prepare(
        `SELECT 'reform:'||id id,source_url url FROM president_reforms UNION ALL
 SELECT 'document:'||reform_id,json_extract(content,'$.currentUrl') FROM president_documents UNION ALL
 SELECT 'metric:'||m.id,coalesce(m.source_url,r.source_url) FROM president_metrics m LEFT JOIN president_reforms r ON r.id=m.reform_id UNION ALL
 SELECT 'profile:1',source_url FROM president_profile`,
      )
      .all()
      .map((r) => [String(r.id), String(r.url)]),
  );
  for (const r of db.prepare("SELECT * FROM president_editor_drafts WHERE state IN ('draft','reviewed')").all()) {
    const id = r.entity + ":" + r.record_key,
      d = JSON.parse(String(r.content));
    if (!source.has(id)) source.set(id, d.sourceUrl || d.currentUrl || "");
  }
  function make(id: string, title: string, url: string, hash: string, live: boolean, missing = 0) {
    const r = reviews.get(id),
      data: Fields = r
        ? JSON.parse(String(r.content))
        : { stage: "unknown", status: "pending", origin: "unknown", note: "" };
    const stale =
      !!r && ((hash !== data.hash && !!hash) || Date.now() - Date.parse(String(r.updated)) > 180 * 86400000);
    return {
      id,
      title,
      url,
      hash,
      live,
      missing,
      stale,
      revision: Number(r?.revision || 0),
      updated: String(r?.updated || ""),
      data,
      link: links.get(url),
      trusted: domainAllowed(db, url),
      eligible: allowedLink(url),
    };
  }
  const records = ru.map((item, i) => {
    const id = item.entity + ":" + item.key;
    return make(
      id,
      item.fields.title || item.fields.label || item.fields.fullName || item.key,
      item.entity === "source" ? item.key : source.get(id) || "",
      item.hash,
      item.originalLive,
      [item, en[i]].filter((t) => t?.state === "missing").length,
    );
  });
  const areas = regions.map((r) => {
    const id = "region:" + r.id;
    const saved = reviews.get(id);
    return {
      ...make(id, r.names.uz, saved ? JSON.parse(String(saved.content)).url : "", "", false),
      names: r.names,
      mhobt: r.mhobt,
    };
  });
  return { records, areas, staleTranslations: [...ru, ...en].filter((r) => r.state === "stale").length };
}
export function qualityBoard() {
  return accessPresidentDatabase(inventory);
}
export function review(input: Record<string, unknown>, actor: string) {
  return accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    const { records, areas } = inventory(db);
    const row = [...records, ...areas].find((r) => r.id === input.id);
    if (!row || row.revision !== input.revision || row.hash !== input.hash)
      throw new EditorError("Versiya yangilangan.", 409);
    const data: Fields = { ...row.data, url: row.url, hash: row.hash };
    const values = input.data as Fields;
    for (const k of [
      "stage",
      "status",
      "origin",
      "note",
      ...(row.id.startsWith("region:") ? ["2025", "2026", "2027", "2028", "total"] : []),
    ]) {
      const v = values?.[k];
      if (typeof v !== "string" || v.length > 1500) throw new EditorError("Maydonni tekshiring.");
      data[k] = v.trim();
    }
    if (
      !["plan", "result", "ongoing", "completed", "initiative", "unknown"].includes(data.stage) ||
      !["compared", "verified", "pending", "disputed"].includes(data.status) ||
      !["unknown", "official", "independent", "reviewed"].includes(data.origin)
    )
      throw new EditorError("Holatni tanlang.");
    if (row.id.startsWith("region:")) {
      if (
        !row.url ||
        data.stage !== "plan" ||
        ["2025", "2026", "2027", "2028", "total"].some((k) => !/^\d{1,5}(\.\d)?$/.test(data[k]))
      )
        throw new EditorError("Hudud rejasini tekshiring.");
    }
    if (data.status === "verified" && (!data.note || !row.trusted))
      throw new EditorError("Manba va tekshiruv izohi kerak.");
    db.prepare(
      "INSERT INTO president_quality VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content,revision=excluded.revision,updated=excluded.updated",
    ).run(row.id, JSON.stringify(data), row.revision + 1, new Date().toISOString());
    logChange(db, "quality", row.id, actor, "Audit", { data: row.data }, { data });
    db.exec("COMMIT");
    return { ok: true };
  }, true);
}
export async function checkLink(url: string) {
  if (!allowedLink(url)) throw new EditorError("Domen ruxsat etilmagan.");
  const timestamp = new Date().toISOString();
  accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    if (!domainAllowed(db, url) || !inventory(db).records.some((row) => row.url === url))
      throw new EditorError("Manba topilmadi.");
    const since = new Date(Date.now() - 60000).toISOString();
    if (
      db.prepare("SELECT 1 FROM president_link_checks WHERE checked>? AND url=?").get(since, url) ||
      Number(db.prepare("SELECT count(*) n FROM president_link_checks WHERE checked>?").get(since)?.n) >= 6
    )
      throw new EditorError("Bir daqiqa kuting.", 429);
    db.prepare("INSERT OR REPLACE INTO president_link_checks VALUES(?,'unknown',?)").run(url, timestamp);
    db.exec("COMMIT");
  }, true);
  const status = await probe(url);
  accessPresidentDatabase(
    (db) =>
      db.prepare("UPDATE president_link_checks SET status=? WHERE url=? AND checked=?").run(status, url, timestamp),
    true,
  );
  return { status };
}
