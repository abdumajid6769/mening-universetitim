import assert from "node:assert/strict";
import seed from "../database/public-seed.json" with { type: "json" };
import { validStrategy } from "../src/lib/strategy-model.ts";
import { coverage as originalCoverage } from "../src/data/president-water.ts";

assert.equal(seed.format, "president-public-seed-v1");

function insert(db, table, columns, conflict, row) {
  const sql = `INSERT INTO ${table} (${columns.join(",")}) VALUES (${columns.map(() => "?").join(",")})
    ON CONFLICT (${conflict.join(",")}) DO NOTHING`;
  db.prepare(sql).run(...columns.map((column) => row[column] ?? null));
}

export function importPublicSeed(db, previousVersion = 0) {
  for (const row of [...seed.atlas, ...seed.strategies])
    assert(row.state === "published" && row.live);
  for (const row of seed.strategies)
    assert(validStrategy(JSON.parse(row.live), true));
  for (const row of seed.translations)
    assert(
      row.state === "published" &&
        row.live_content &&
        row.content === row.live_content &&
        row.live_hash === row.source_hash,
    );
  for (const row of [
    ...seed.sources,
    ...seed.reforms,
    ...seed.documents,
    ...seed.metrics,
  ])
    assert.equal(row.archived, 0);
  assert(seed.sources.every((row) => row.verification === "verified"));
  for (const row of seed.sources)
    insert(
      db,
      "president_sources",
      [
        "url",
        "name",
        "label",
        "published",
        "verification",
        "type",
        "checked_at",
        "archived",
      ],
      ["url"],
      row,
    );
  for (const row of seed.profile)
    insert(
      db,
      "president_profile",
      ["id", "source_url", "biography", "coverage"],
      ["id"],
      row,
    );
  // Advance only the exact original Stage5 coverage, preserving editorial changes.
  if (previousVersion === 8)
    db.prepare(
      "UPDATE president_profile SET coverage=? WHERE id=1 AND coverage=? AND biography=?",
    ).run(
      seed.profile[0].coverage,
      JSON.stringify(originalCoverage),
      seed.profile[0].biography,
    );
  for (const row of seed.reforms)
    insert(
      db,
      "president_reforms",
      [
        "id",
        "date",
        "region",
        "source_url",
        "content",
        "checked_at",
        "archived",
      ],
      ["id"],
      row,
    );
  for (const row of seed.documents)
    insert(
      db,
      "president_documents",
      [
        "reform_id",
        "content",
        "kind",
        "legal_status",
        "checked_at",
        "archived",
      ],
      ["reform_id"],
      row,
    );
  for (const row of seed.metrics)
    insert(
      db,
      "president_metrics",
      [
        "id",
        "reform_id",
        "kind",
        "region",
        "source_url",
        "content",
        "checked_at",
        "year_from",
        "year_to",
        "methodology",
        "series",
        "archived",
        "period_start",
        "period_end",
      ],
      ["id"],
      row,
    );
  for (const row of seed.reformSources)
    db.prepare(
      "INSERT INTO president_reform_sources (reform_id,source_url) VALUES (?,?) ON CONFLICT(reform_id,source_url) DO NOTHING",
    ).run(row.reform_id, row.source_url);
  for (const row of seed.translations)
    insert(
      db,
      "president_translations",
      [
        "entity",
        "record_key",
        "locale",
        "source_hash",
        "content",
        "state",
        "revision",
        "live_hash",
        "live_content",
      ],
      ["entity", "record_key", "locale"],
      row,
    );
  for (const row of seed.atlas)
    insert(
      db,
      "president_atlas",
      ["id", "draft", "live", "state", "revision"],
      ["id"],
      { ...row, draft: row.live },
    );
  for (const row of seed.strategies)
    insert(
      db,
      "president_strategies",
      ["id", "draft", "live", "state", "revision"],
      ["id"],
      { ...row, draft: row.live },
    );
}

export function publicSeedCounts() {
  return Object.fromEntries([
    ["reforms", seed.reforms.length],
    ["documents", seed.documents.length],
    ["sources", seed.sources.length],
    ["metrics", seed.metrics.length],
    ["reformSources", seed.reformSources.length],
    ["translations", seed.translations.length],
    ["atlas", seed.atlas.length],
    ["strategies", seed.strategies.length],
  ]);
}
