import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

test("Isolated backup, export, restore and conflict protection", t => {
  const cwd = mkdtempSync(join(tmpdir(), "president-transfer-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const source = join(cwd, "source.sqlite");
  const target = join(cwd, "restored.sqlite");
  function run(script, args, success = true) {
    const result = spawnSync(process.execPath, [join(import.meta.dirname, script), ...args], {
      cwd, env: { ...process.env, PRESIDENT_DB_PATH: source }, encoding: "utf8",
    });
    assert.equal(result.status, success ? 0 : 1, result.stderr);
  }
  const cli = "president-transfer.mjs";
  run("init-president-db.mjs", []);
  const db = new DatabaseSync(source);
  try {
    db.exec("INSERT INTO president_editor_drafts VALUES ('reform','example','{}','archived',2,'2026-01-01','private-actor')");
    db.exec("INSERT INTO president_editor_attempts VALUES (1,1,1)");
  } finally { db.close(); }
  const before = readFileSync(source);
  run(cli, ["backup"]);
  const file = folder => {
    const path = join(cwd, ".data", folder);
    return join(path, readdirSync(path)[0]);
  };
  run(cli, ["export", file("backups")]);
  const json = file("exports");
  const raw = readFileSync(json, "utf8");
  assert.doesNotMatch(raw, /private-actor|changed_by|editor_sessions|editor_attempts|token_hash/);
  run(cli, ["import", json, target]);
  const original = readFileSync(target);
  run(cli, ["import", json, target]);
  run(cli, ["verify", target]);
  const bundle = JSON.parse(raw);
  bundle.data.editor_drafts[0].revision++;
  writeFileSync(json, JSON.stringify(bundle));
  run(cli, ["import", json, join(cwd, "bad.sqlite")], false);
  const save = () => {
    bundle.sha256 = createHash("sha256").update(JSON.stringify(bundle.data)).digest("hex");
    writeFileSync(json, JSON.stringify(bundle));
  };
  save();
  run(cli, ["import", json, target], false);
  bundle.data.documents[0].reform_id = "missing-parent";
  save();
  run(cli, ["import", json, join(cwd, "broken.sqlite")], false);
  assert.equal(readdirSync(cwd).filter(name => name.endsWith(".sqlite")).length, 2);
  assert.deepEqual(readFileSync(source), before);
  assert.deepEqual(readFileSync(target), original);
});
