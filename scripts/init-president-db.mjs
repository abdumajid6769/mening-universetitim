import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { presidentDatabasePath } from "../src/lib/president-water-db.ts";
import { seedCms } from "./cms-seed.mjs";
import { migrations, validVersions } from "./president-migrations.mjs";
import { importPublicSeed } from "./public-seed.mjs";

const filename = presidentDatabasePath();
mkdirSync(dirname(filename), { recursive: true });
const db = new DatabaseSync(filename);
const sql = (name) =>
  readFileSync(
    new URL("../database/president-water/" + name + ".sql", import.meta.url),
    "utf8",
  );

try {
  db.exec(
    "PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; BEGIN IMMEDIATE",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS president_migrations (version INTEGER PRIMARY KEY) STRICT",
  );
  const applied = db
    .prepare("SELECT version FROM president_migrations ORDER BY version")
    .all();
  if (!validVersions(applied)) throw new Error("Sxema versiyasi mos emas");
  const mark = db.prepare("INSERT INTO president_migrations VALUES (?)");
  for (let i = applied.length; i < migrations.length; i++) {
    db.exec(sql(migrations[i]));
    if (migrations[i] === "012-public-seed") {
      importPublicSeed(db, applied.length);
      // Fresh CMS settings must reflect the public profile, including its coverage dates.
      seedCms(db);
    }
    mark.run(i + 1);
  }
  db.exec(sql("indexes"));
  if (db.prepare("PRAGMA foreign_key_check").get())
    throw new Error("Tashqi kalit xatosi");
  db.exec("COMMIT");
  console.log(
    "Prezident bo‘limi uchun SQLite migratsiyasi va boshlang‘ich yozuvlar tayyor.",
  );
} catch (error) {
  if (db.isTransaction) db.exec("ROLLBACK");
  throw error;
} finally {
  db.close();
}
