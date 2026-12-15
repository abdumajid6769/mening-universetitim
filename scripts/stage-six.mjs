import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { translationList, checkTranslation, originals } from "../src/lib/water-translations.ts";
import { presidentDatabasePath } from "../src/lib/president-water-db.ts";
const { rows, reg, notes } = JSON.parse(readFileSync(new URL("../database/audit-6.json", import.meta.url)));
const db = new DatabaseSync(presidentDatabasePath());
const now = new Date().toISOString(),
  actor = "audit-6",
  json = JSON.stringify;
const run = (sql, ...args) => db.prepare(sql).run(...args);
function history(entity, key, data) {
  run(
    "INSERT INTO president_history(entity,record_key,actor,created,reason,previous,next) VALUES(?,?,?,?,?,'null',?)",
    entity,
    key,
    actor,
    now,
    "6-bosqich · manbani solishtirish",
    json({ data, state: "draft", revision: 1 }),
  );
}
function quality(id, data) {
  if (run("INSERT OR IGNORE INTO president_quality VALUES(?,?,1,?)", id, json(data), now).changes)
    history("quality", id, data);
}
try {
  db.exec("BEGIN IMMEDIATE");
  const list = originals(db);
  const get = (table, key) => db.prepare("SELECT * FROM president_" + table + " WHERE id=?").get(key);
  for (const item of list) {
    const { entity, key } = item;
    const parent = entity === "document" ? get("reforms", key) : null;
    const record =
      entity === "source"
        ? db.prepare("SELECT * FROM president_sources WHERE url=?").get(key)
        : parent || get(entity === "profile" ? "profile" : entity + "s", key);
    const url = entity === "source" ? key : record.source_url || get("reforms", record.reform_id)?.source_url;
    const content = JSON.parse(record.content || "{}");
    const kind = record.kind || content.kind;
    const stage =
      (entity === "document" || (entity === "reform" && kind === "document")) &&
      !["pq-2910", "pf-6024", "pq-5005", "pq-250", "pq-2731", "pq-343", "pq-4040", "pq-47", "pq-144"].includes(key)
        ? "unknown"
        : kind === "target"
          ? "plan"
          : kind === "result"
            ? "result"
            : kind === "initiative"
              ? "initiative"
              : kind === "document"
                ? "plan"
                : "unknown";
    const doc =
      entity === "document"
        ? JSON.parse(db.prepare("SELECT content FROM president_documents WHERE reform_id=?").get(key).content)
        : null;
    const review =
      !notes[url] ||
      [
        "annual-saving",
        "ten-month-saving-2026",
        "winter-canal-cleaning-plan-2026",
        "2026-kuzgi-kanallar-rejasi",
        "2026-on-oy-suv-tejalishi",
        "irrigation-target",
        "irrigatsiya-maqsadi",
        "pq-250",
      ].includes(key);
    quality(entity + ":" + key, {
      url: doc?.currentUrl || url,
      note: notes[url] || "",
      stage: entity === "source" ? "unknown" : stage,
      status: review ? "pending" : "compared",
      origin: "unknown",
      hash: item.hash,
    });
  }
  for (const row of rows) {
    const { key, entity, fixed, fields } = row;
    const values = (i) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.split("|")[i]]));
    const data = { ...fixed, ...values(0) };
    if(entity==='source')assert(data.name&&data.label&&data.published)
    const old = db.prepare("SELECT * FROM president_editor_drafts WHERE entity=? AND record_key=?").get(entity, key);
    if (old) {
      assert.equal(old.changed_by, actor, "Mavjud yozuvga tegilmadi");
      continue;
    }
    assert(!list.some((i) => i.entity === entity && i.key === key));
    if (entity === "document")
      assert(
        !db.prepare("SELECT 1 FROM president_documents WHERE json_extract(content,'$.number')=?").get(data.number),
      );
    run("INSERT INTO president_editor_drafts VALUES(?,?,?,'draft',1,?,?)", entity, key, json(data), now, actor);
    history(entity, key, data);
    const hash = createHash("sha256").update(json(data)).digest("hex");
    quality(entity + ":" + key, {
      url: row.source,
      note: "Asl sahifa solishtirildi. Muharrir tasdig‘i kutilmoqda.",
      stage: entity === "source" ? "unknown" : entity === "metric" && fixed.kind === "result" ? "result" : row.stage,
      status: "compared",
      origin: "independent",
      hash,
    });
    for (const [index, l] of ["ru", "en"].entries()) {
      const trans = Object.fromEntries(
        Object.entries(values(index + 1)).map(([k, v]) => [
          ["issue", "action", "outcome"].includes(k) ? "details." + k : k,
          v,
        ]),
      );
      run(
        "INSERT INTO president_translations VALUES(?,?,?,?,?,'draft',1,NULL,NULL)",
        entity,
        key,
        l,
        hash,
        json(trans),
      );
      history(entity + "." + l, key, trans);
    }
  }
  for (const r of reg) {
    const [a, b, c, d] = r.years.map(String);
    quality("region:" + r.id, {
      url: get("reforms", "pq-250").source_url,
      stage: "plan",
      status: r.id === "sirdaryo" ? "pending" : "compared",
      origin: "unknown",
      total: String(r.total),
      2025: a,
      2026: b,
      2027: c,
      2028: d,
      note: "PQ-250 dasturi, 2-ilova. Kanal qurish va rekonstruksiya qilish rejasi, km.",
    });
  }
  const sums = reg.reduce((s, r) => s.map((v, i) => v + Math.round(10 * r.years[i])), [0, 0, 0, 0]);
  assert.deepEqual(sums, [5866, 5742, 6642, 7265]);
  for (const l of ["ru", "en"]) {
    const translations = translationList(db, l);
    const issues = translations.filter((i) => !checkTranslation(i.fields, i.data));
    console.log(
      l,
      translations.length,
      "raqam yoki maydon tafovutlari",
      issues.map((i) => i.entity + ":" + i.key),
    );
    assert(!issues.some((i) => !i.originalLive));
  }
  assert(!db.prepare("PRAGMA foreign_key_check").get());
  db.exec("COMMIT");
} finally {
  db.close();
}
