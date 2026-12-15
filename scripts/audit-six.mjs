import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { checkTranslation, translationList } from "../src/lib/water-translations.ts";
import { presidentDatabasePath } from "../src/lib/president-water-db.ts";
const db = new DatabaseSync(presidentDatabasePath(), { readOnly: true });
const seed = JSON.parse(readFileSync(new URL("../database/audit-6.json", import.meta.url)));
const rows = (table) => db.prepare("SELECT * FROM president_" + table).all();
const list = rows("editor_drafts"),
  originals = rows("reforms"),
  docs = rows("documents"),
  metrics = rows("metrics");
const sourceSet = new Set([
  ...rows("sources").map((r) => r.url),
  ...list.filter((r) => r.entity === "source").map((r) => r.record_key),
]);
const allKeys = new Set([
  ...originals.map((r) => r.id),
  ...list.filter((r) => r.entity === "reform").map((r) => r.record_key),
]);
assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
const lang = ["ru", "en"].map((l) => translationList(db, l));
for (const items of lang) for (const entry of items) assert(checkTranslation(entry.fields, entry.data), entry.key);
const byId = new Map(rows("quality").map((r) => [r.id, JSON.parse(r.content)]));
const numbers = docs.map((d) => JSON.parse(d.content).number);
for (const row of seed.rows) {
  const d = list.find((r) => r.entity === row.entity && r.record_key === row.key);
  assert.equal(d?.state, "draft");
  const data = JSON.parse(d.content);
  assert(sourceSet.has(row.source));
  if (row.entity === "reform" || row.entity === "metric") assert.equal(data.sourceUrl, row.source);
  if (row.entity === "document") {
    numbers.push(data.number);
    assert(allKeys.has(row.key));
    assert.equal(data.currentUrl, row.source);
  }
  if (row.entity === "metric") {
    assert(+data.value > 0 && data.methodology && data.unit && data.region);
    if (data.reformId) assert(allKeys.has(data.reformId));
  }
  for (const items of lang) {
    const tr = items.find((i) => i.entity === row.entity && i.key === row.key);
    assert(tr && !tr.live && tr.state === "draft" && !tr.originalLive);
  }
}
assert.equal(new Set(numbers).size, numbers.length);
const reforms = [...originals.map((r) => r.id), ...seed.rows.filter((r) => r.entity === "reform").map((r) => r.key)];
assert.equal(new Set(reforms).size, reforms.length);
const out = [
  "# 6-bosqich. Yozuvlar bo‘yicha audit varaqasi",
  "",
  "2026-yil 15-dekabr. Quyida dastlabki 30 islohot, 21 hujjat va 7 ko‘rsatkich alohida satrlarda berilgan. Har bir havola tegishli asl matnga olib boradi. Ruscha va inglizcha maydonlarning bo‘sh emasligi, raqamlar va asosiy hujjat kodlari tekshirildi. Bu mustaqil til ekspertizasi o‘rnini bosmaydi. Amaldagi huquqiy kuch haqida xulosa chiqarish uchun LexUZdagi so‘nggi tahrirni qayta ochish kerak.",
  "",
  "| Turi | Yozuv va manba | Sana yoki davr | Hudud | Solishtirish natijasi |",
  "|---|---|---|---|---|",
];
for (const entry of lang[0]) {
  const { entity, key } = entry;
  if (!entry.originalLive || !["reform", "document", "metric"].includes(entity)) continue;
  const metric = entity === "metric" ? metrics.find((r) => r.id === key) : null;
  const reform = originals.find((r) => r.id === (metric ? metric.reform_id : key));
  const doc = entity === "document" ? JSON.parse(docs.find((r) => r.reform_id === key).content) : null;
  const data = JSON.parse((metric || reform).content);
  const audit = byId.get(entity + ":" + key);
  assert(sourceSet.has(metric?.source_url || reform?.source_url));
  const name = doc
    ? doc.number + " · " + doc.title
    : metric
      ? data.label + " · " + data.value + " " + data.unit
      : data.title;
  out.push(
    "| " +
      { reform: "Islohot", document: "Hujjat", metric: "Statistika" }[entity] +
      " | [" +
      name +
      "](" +
      audit.url +
      ") | " +
      (metric ? data.period : reform.date) +
      " | " +
      (metric?.region || reform?.region) +
      " | " +
      audit.note +
      (doc ? " Bazadagi izoh — " + doc.status : "") +
      " |",
  );
}
assert.equal(out.length, 64);
out.push(
  "",
  "## Hududiy reja, kilometr",
  "",
  "[PQ-250 dasturining 2-ilovasi](https://lex.uz/uz/docs/-7686130). Jadvaldagi qiymatlar qabul qilingan reja. Toshkent shahri alohida ko‘rsatilmagan.",
  "",
  "| MHOBT | Hudud | 2025 | 2026 | 2027 | 2028 | Manbadagi jami |",
  "|---|---|---:|---:|---:|---:|---:|",
);
const regions = JSON.parse(readFileSync(new URL("../public/maps/uzbekistan/adm1-v1/regions.json", import.meta.url)));
for (const r of regions) {
  const v = byId.get("region:" + r.id);
  out.push(
    "| " +
      r.mhobt +
      " | " +
      r.names.uz +
      " | " +
      (v
        ? ["2025", "2026", "2027", "2028", "total"].map((k) => v[k].replace(".", ",")).join(" | ")
        : "— | — | — | — | Ma’lumot mavjud emas") +
      " |",
  );
}
out.push(
  "",
  "Sirdaryo bo‘yicha yillik qiymatlar 238,0 km, manbadagi jami 238,1 km. Asl qiymatlar saqlandi. Hisobda ikki natijani bir-biriga almashtirish mumkin emas.",
  "",
  "## Yangi qoralamalar va manbalari",
  "",
  "| Tur | Mazmun | Manba |",
  "|---|---|---|",
);
for (const r of seed.rows) {
  const data = JSON.parse(list.find((d) => d.entity === r.entity && d.record_key === r.key).content);
  const value = data.value
    ? " · " + data.value + " " + data.unit + " · " + data.region + " · " + data.period + " · " + data.methodology
    : "";
  out.push(
    "| " +
      { source: "Manba", reform: "Islohot", metric: "Statistika", document: "Hujjat" }[r.entity] +
      " | " +
      (data.date || data.published || data.number || "") +
      " " +
      (data.label || data.title) +
      value +
      " | [Asl sahifa](" +
      r.source +
      ") |",
  );
}
if (process.argv.includes("--report")) writeFileSync("BOSQICH-6-AUDIT.md", out.join("\n") + "\n");
console.log("Audit OK", lang[0].length, lang[1].length, seed.rows.length, regions.length);
db.close();
