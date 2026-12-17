import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const source = process.env.PRESIDENT_DB_PATH;
assert(source && isAbsolute(source), "PRESIDENT_DB_PATH must be an absolute path");
const db = new DatabaseSync(resolve(source), { readOnly: true });

function rows(table, columns, where = "1=1", order = columns[0]) {
  return db
    .prepare(`SELECT ${columns.join(",")} FROM ${table} WHERE ${where} ORDER BY ${order}`)
    .all();
}

try {
  const reforms = rows(
    "president_reforms",
    ["id", "date", "region", "source_url", "content", "checked_at", "archived"],
    "archived=0",
    "date,id",
  );
  const translations = rows(
    "president_translations",
    ["entity", "record_key", "locale", "source_hash", "live_content", "revision", "live_hash"],
    "state='published' AND live_content IS NOT NULL",
    "entity,record_key,locale",
  ).map((row) => ({
    ...row,
    content: row.live_content,
    state: "published",
  }));
  const seed = {
    format: "president-public-seed-v1",
    profile: rows("president_profile", ["id", "source_url", "biography", "coverage"], "id=1"),
    sources: rows(
      "president_sources",
      ["url", "name", "label", "published", "verification", "type", "checked_at", "archived"],
      "archived=0",
      "url",
    ),
    reforms,
    documents: rows(
      "president_documents",
      ["reform_id", "content", "kind", "legal_status", "checked_at", "archived"],
      "archived=0",
      "reform_id",
    ),
    metrics: rows(
      "president_metrics",
      ["id", "reform_id", "kind", "region", "source_url", "content", "checked_at", "year_from", "year_to", "methodology", "series", "archived", "period_start", "period_end"],
      "archived=0",
      "id",
    ),
    reformSources: rows(
      "president_reform_sources",
      ["reform_id", "source_url"],
      "EXISTS (SELECT 1 FROM president_reforms r WHERE r.id=president_reform_sources.reform_id AND r.archived=0)",
      "reform_id,source_url",
    ),
    translations,
    atlas: rows(
      "president_atlas",
      ["id", "live", "state", "revision"],
      "state='published' AND live IS NOT NULL",
      "id",
    ),
    strategies: rows(
      "president_strategies",
      ["id", "live", "state", "revision"],
      "state='published' AND live IS NOT NULL",
      "id",
    ),
  };

  assert.equal(seed.reforms.length, 30);
  assert.equal(seed.documents.length, 21);
  assert.equal(seed.sources.length, 35);
  assert.equal(seed.metrics.length, 7);
  assert.equal(seed.reformSources.length, 3);
  assert.equal(seed.translations.length, 188);
  assert.equal(seed.atlas.length, 374);
  assert.equal(seed.strategies.length, 7);
  writeFileSync(
    new URL("../database/public-seed.json", import.meta.url),
    JSON.stringify(seed) + "\n",
    { flag: "w" },
  );
  console.log("Public seed exported", {
    reforms: seed.reforms.length,
    documents: seed.documents.length,
    sources: seed.sources.length,
    metrics: seed.metrics.length,
    reformSources: seed.reformSources.length,
    translations: seed.translations.length,
    atlas: seed.atlas.length,
    strategies: seed.strategies.length,
  });
} finally {
  db.close();
}
