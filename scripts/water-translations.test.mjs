import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { changeTranslation, translationList, translator } from "../src/lib/water-translations.ts";

test("Catalog keys match in all three languages", () => {
  const keys = (value) =>
    Object.entries(value)
      .flatMap(([name, v]) => (typeof v === "string" ? [name] : keys(v).map((k) => name + "." + k)))
      .sort();
  const read = (lang) =>
    JSON.parse(readFileSync(new URL("../src/messages/" + lang + ".json", import.meta.url), "utf8"));
  for (const l of ["en", "ru"]) assert.deepEqual(keys(read(l)), keys(read("uz")));
});
test("Draft isolation, review, publication, numeric checks and stale source", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE president_migrations(version INTEGER PRIMARY KEY)");
  ["001-initial", "002-editorial", "003-editor-integrity", "004-reform-sources", "005-translations"].forEach(
    (name, i) => {
      db.exec(readFileSync(new URL("../database/president-water/" + name + ".sql", import.meta.url), "utf8"));
      db.prepare("INSERT INTO president_migrations VALUES(?)").run(i + 1);
    },
  );
  db.exec(
    "INSERT INTO president_sources(url,name,label,published,verification) VALUES ('https://example.org','Test','PQ-250',NULL,'verified')",
  );
  const current = () => translationList(db, "en")[0];
  const apply = (operation, data) => changeTranslation(db, { ...current(), locale: "en", operation, data });
  const live = () => {
    const target = { label: "PQ-250" };
    translator(db, "en", "missing")("source", "https://example.org", target);
    return target.label;
  };
  assert.equal(current().state, "missing");
  assert.equal(apply("save", { name: "Example", label: "PQ-251" }), true);
  assert.equal(apply("verify"), false);
  const before = current();
  assert.ok(apply("save", { name: "Example", label: "Act PQ-250" }));
  assert.equal(changeTranslation(db, { ...before, locale: "en", operation: "save" }), false);
  assert.equal(apply("publish"), false);
  assert.equal(live(), "missing");
  assert.ok(apply("verify"));
  assert.equal(live(), "missing");
  assert.ok(apply("publish"));
  assert.equal(live(), "Act PQ-250");
  assert.ok(apply("save", { name: "Example", label: "Revised PQ-250" }));
  assert.equal(live(), "Act PQ-250");
  db.exec("UPDATE president_sources SET name='Updated'");
  assert.equal(current().state, "stale");
  assert.equal(live(), "missing");
  assert.equal(apply("verify"), false);
  assert.equal(translationList(db, "ru")[0].state, "missing");
});
