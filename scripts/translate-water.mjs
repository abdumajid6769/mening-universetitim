import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { accessPresidentDatabase } from "../src/lib/president-water-db.ts";
import { originals, checkTranslation, changeTranslation, translationList } from "../src/lib/water-translations.ts";
const dictionary = JSON.parse(readFileSync(new URL("../src/data/water-translations.json", import.meta.url), "utf8"));
const action = process.argv[2] ?? "stage";
if (!["stage", "release-reviewed"].includes(action)) throw new Error("Invalid action");
accessPresidentDatabase((db) => {
  db.exec("BEGIN IMMEDIATE");
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version=5").get()) {
    if (db.prepare("SELECT count(*) AS n FROM president_migrations").get().n !== 4)
      throw new Error("Run migrations 1–4 first");
    db.exec(readFileSync(new URL("../database/president-water/005-translations.sql", import.meta.url), "utf8"));
    db.exec("INSERT INTO president_migrations VALUES (5)");
  }
  const items = originals(db);
  const candidates = [];
  for (const [index, locale] of ["ru", "en"].entries()) {
    for (const item of items) {
      const data = Object.fromEntries(Object.entries(item.fields).map(([k, v]) => [k, dictionary[v]?.[index]]));
      if (!checkTranslation(item.fields, data)) continue;
      candidates.push({ ...item, locale, data });
      if (action === "stage")
        db.prepare(
          `INSERT INTO president_translations(entity,record_key,locale,source_hash,content,state,revision)
        VALUES(?,?,?,?,?,'draft',1) ON CONFLICT DO NOTHING`,
        ).run(item.entity, item.key, locale, item.hash, JSON.stringify(data));
    }
  }
  db.exec("COMMIT");
  if (action === "release-reviewed") {
    const edition = db
      .prepare("SELECT entity,record_key,locale,source_hash,content FROM president_translations ORDER BY 1,2,3")
      .all();
    if (
      createHash("sha256").update(JSON.stringify(edition)).digest("hex") !==
      "f8621bf5b7238a6f0e07e8e4ccd2bb488638adb36350bbcd89566b4350157630"
    )
      throw new Error("Edition differs from the reviewed text. Review in editor.");
    // Only the exact individually checked local edition may be released.
    for (const locale of ["ru", "en"]) {
      for (const item of translationList(db, locale)) {
        const expected = candidates.find((c) => c.key === item.key && c.entity === item.entity && c.locale === locale);
        if (
          !expected ||
          item.state !== "draft" ||
          item.revision !== 1 ||
          JSON.stringify(item.data) !== JSON.stringify(expected.data)
        )
          continue;
        if (
          !changeTranslation(db, { ...item, locale, operation: "verify" }) ||
          !changeTranslation(db, { ...item, locale, revision: 2, operation: "publish" })
        )
          throw new Error("Revision conflict");
      }
    }
  }
  for (const locale of ["ru", "en"])
    console.log(
      locale,
      translationList(db, locale).length,
      "live",
      translationList(db, locale).filter((x) => x.live).length,
    );
}, true);
