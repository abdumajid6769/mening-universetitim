import {seedCms} from './cms-seed.mjs'
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { annualResult, biography, coverage, reforms } from "../src/data/president-water.ts";
import { presidentDatabasePath } from "../src/lib/president-water-db.ts";

const filename = presidentDatabasePath();
mkdirSync(dirname(filename), { recursive: true });
const db = new DatabaseSync(filename);

try {
  db.exec("PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE");
  db.exec("CREATE TABLE IF NOT EXISTS president_migrations (version INTEGER PRIMARY KEY) STRICT");
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version = 1").get()) {
    db.exec(readFileSync(new URL("../database/president-water/001-initial.sql", import.meta.url), "utf8"));
    db.exec("INSERT INTO president_migrations VALUES (1)");
  }

  const insertSource = db.prepare(`
    INSERT INTO president_sources (url, name, label, published, verification) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(url) DO NOTHING`);
  function addSource(source, label) {
    insertSource.run(source.url, source.name, label, source.published, source.verification);
  }

  const { source, presidency, ...fields } = biography;
  addSource(source, "Tarjimayi hol");
  const dates = presidency.map(({ source: entrySource, ...item }) => {
    if (entrySource) addSource(entrySource, "Prezident lavozimiga kirish");
    return { ...item, sourceUrl: entrySource?.url };
  });
  db.prepare(`INSERT INTO president_profile (id, source_url, biography, coverage) VALUES (1, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING`).run(source.url, JSON.stringify({ ...fields, presidency: dates }), JSON.stringify(coverage));

  const insertReform = db.prepare(`INSERT INTO president_reforms (id, date, region, source_url, content) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING`);
  const insertDocument = db.prepare(`INSERT INTO president_documents (reform_id, content) VALUES (?, ?)
    ON CONFLICT(reform_id) DO NOTHING`);
  const insertMetric = db.prepare(`INSERT INTO president_metrics (id, reform_id, kind, region, source_url, content) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT DO NOTHING`);

  for (const { id, date, region, source: reformSource, document, metric, ...reform } of reforms) {
    addSource(reformSource, document?.number ?? reform.referenceNumber ?? reform.title);
    insertReform.run(id, date, region, reformSource.url, JSON.stringify(reform));
    if (document) insertDocument.run(id, JSON.stringify(document));
    if (metric) insertMetric.run(metric.id, id, reform.kind, null, null, JSON.stringify(metric));
  }
  addSource(annualResult.source, "2025-yil faoliyat yakunlari");
  insertMetric.run(annualResult.metric.id, null, "result", annualResult.region, annualResult.source.url, JSON.stringify(annualResult.metric));
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version = 2").get()) {
    db.exec(readFileSync(new URL("../database/president-water/002-editorial.sql", import.meta.url), "utf8"));
    db.exec("INSERT INTO president_migrations VALUES (2)");
  }
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version = 3").get()) {
    db.exec(readFileSync(new URL("../database/president-water/003-editor-integrity.sql", import.meta.url), "utf8"));
    db.exec("INSERT INTO president_migrations VALUES (3)");
  }
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version = 4").get()) {
    db.exec(readFileSync(new URL("../database/president-water/004-reform-sources.sql", import.meta.url), "utf8"));
    db.exec("INSERT INTO president_migrations VALUES (4)");
  }
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version=5").get()) {
    db.exec(readFileSync(new URL("../database/president-water/005-translations.sql", import.meta.url), "utf8"));
    db.exec("INSERT INTO president_migrations VALUES (5)");
  }
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version=6").get()) {
    db.exec(readFileSync(new URL("../database/president-water/006-cms.sql", import.meta.url),"utf8"));
    seedCms(db);
    db.exec("INSERT INTO president_migrations VALUES (6)");
  }
  if(!db.prepare("SELECT 1 FROM president_migrations WHERE version=7").get()){
    db.exec(readFileSync(new URL("../database/president-water/007-quality.sql",import.meta.url),"utf8"));
    db.exec("INSERT INTO president_migrations VALUES(7)")
  }
  if(!db.prepare("SELECT 1 FROM president_migrations WHERE version=8").get()){
    db.exec(readFileSync(new URL("../database/president-water/008-atlas.sql",import.meta.url),"utf8"));
    db.exec("INSERT INTO president_migrations VALUES(8)")
  }
  db.exec("COMMIT");
  console.log("Prezident bo‘limi uchun SQLite migratsiyasi va boshlang‘ich yozuvlar tayyor.");
} finally {
  db.close();
}
