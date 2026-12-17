import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { importPublicSeed, publicSeedCounts } from "./public-seed.mjs";

test("public seed imports allowlisted published content idempotently", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(readFileSync("database/president-water/001-initial.sql", "utf8"));
    for (const migration of [
      "002-editorial",
      "003-editor-integrity",
      "004-reform-sources",
      "005-translations",
      "006-cms",
      "007-quality",
      "008-atlas",
      "009-strategies",
      "010-regional",
      "011-monitor",
    ])
      db.exec(
        readFileSync(`database/president-water/${migration}.sql`, "utf8"),
      );
    importPublicSeed(db);
    const first = db
      .prepare("SELECT id,date,content FROM president_reforms ORDER BY id")
      .all();
    const counts = publicSeedCounts();
    assert.equal(
      db
        .prepare("SELECT count(*) n FROM president_reforms WHERE archived=0")
        .get().n,
      30,
    );
    assert.equal(
      db
        .prepare("SELECT count(*) n FROM president_documents WHERE archived=0")
        .get().n,
      21,
    );
    assert.equal(
      db
        .prepare("SELECT count(*) n FROM president_sources WHERE archived=0")
        .get().n,
      35,
    );
    assert.equal(
      db
        .prepare("SELECT count(*) n FROM president_metrics WHERE archived=0")
        .get().n,
      7,
    );
    assert.equal(
      db.prepare("SELECT count(*) n FROM president_reform_sources").get().n,
      3,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_translations WHERE state='published'",
        )
        .get().n,
      188,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_atlas WHERE state='published' AND live IS NOT NULL",
        )
        .get().n,
      374,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_strategies WHERE state='published' AND live IS NOT NULL",
        )
        .get().n,
      7,
    );
    importPublicSeed(db);
    assert.deepEqual(
      db
        .prepare("SELECT id,date,content FROM president_reforms ORDER BY id")
        .all(),
      first,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_translations WHERE state='published'",
        )
        .get().n,
      counts.translations,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_atlas WHERE state='published'",
        )
        .get().n,
      counts.atlas,
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_strategies WHERE state='published'",
        )
        .get().n,
      counts.strategies,
    );
    assert.equal(
      db.prepare("SELECT count(*) n FROM president_updates").get().n,
      0,
    );
    assert.equal(
      db.prepare("SELECT count(*) n FROM president_history").get().n,
      0,
    );
    assert.equal(
      db.prepare("SELECT count(*) n FROM president_editor_drafts").get().n,
      0,
    );
    assert.equal(
      db.prepare("SELECT count(*) n FROM president_editor_sessions").get().n,
      0,
    );
    db.exec(
      "UPDATE president_reforms SET content=json_set(content, '$.title', 'Newer title') WHERE id='pq-250'",
    );
    db.exec(
      "UPDATE president_atlas SET draft='{}', state='draft', revision=99 WHERE id=(SELECT min(id) FROM president_atlas)",
    );
    importPublicSeed(db, 11);
    assert.equal(
      db
        .prepare(
          "SELECT json_extract(content,'$.title') AS title FROM president_reforms WHERE id='pq-250'",
        )
        .get().title,
      "Newer title",
    );
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM president_atlas WHERE draft='{}' AND state='draft' AND revision=99",
        )
        .get().n,
      1,
    );
    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
  } finally {
    db.close();
  }
});
