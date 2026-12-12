import { createHash, randomUUID } from "node:crypto";
import { existsSync, linkSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { backup, DatabaseSync } from "node:sqlite";
import { presidentDatabasePath } from "../src/lib/president-water-db.ts";

const migrations = ["001-initial", "002-editorial", "003-editor-integrity", "004-reform-sources", "005-translations"];
// Fixed order respects foreign keys. Never derive identifiers from an import file.
const tables = {
  sources: "url name label published verification type checked_at archived",
  profile: "id source_url biography coverage",
  reforms: "id date region source_url content checked_at archived",
  documents: "reform_id content kind legal_status checked_at archived",
  metrics:
    "id reform_id kind region source_url content checked_at year_from year_to methodology series archived period_start period_end",
  reform_sources: "reform_id source_url",
  editor_drafts: "entity record_key content state revision changed_at",
};
const legacy = "president-water/v1";
const format = "president-water/v2";
tables.translations = "entity record_key locale source_hash content state revision live_hash live_content";
const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
function check(ok, reason) {
  if (!ok) throw new Error(reason);
}

function inspect(db) {
  const integrity = db.prepare("PRAGMA integrity_check").all();
  check(integrity.length === 1 && integrity[0].integrity_check === "ok", "SQLite yaxlitligi buzilgan");
  check(!db.prepare("PRAGMA foreign_key_check").get(), "Tashqi kalit xatosi");
  const versions = db.prepare("SELECT version FROM president_migrations ORDER BY version").all();
  check(["1,2,3,4", "1,2,3,4,5"].includes(versions.map((row) => row.version).join()), "Sxema versiyasi mos emas");
  const data = {};
  for (const [name, fields] of Object.entries(tables)) {
    if (name === "translations" && versions.length === 4) {
      data.translations = [];
      continue;
    }
    const columns = fields.split(" ");
    const actual = db
      .prepare("PRAGMA table_info(president_" + name + ")")
      .all()
      .map((row) => row.name);
    const expected = name === "editor_drafts" ? [...columns, "changed_by"] : columns;
    check(actual.join() === expected.join(), "Ustunlar mos emas: " + name);
    const order = name === "translations" ? "1,2,3" : ["reform_sources", "editor_drafts"].includes(name) ? "1,2" : "1";
    data[name] = db.prepare("SELECT " + columns.join() + " FROM president_" + name + " ORDER BY " + order).all();
  }
  check(data.profile.length === 1, "Profil topilmadi");
  return data;
}

function snapshot(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    db.exec("BEGIN");
    return inspect(db);
  } finally {
    db.close();
  }
}

function report(data) {
  console.log("integrity_check: ok, foreign_key_check: 0");
  console.table(Object.fromEntries(Object.entries(data).map(([key, rows]) => [key, rows.length])));
  console.log("SHA-256:", hash(data));
}

function same(a, b) {
  check(hash(a) === hash(b), "Kontent farq qiladi. Mavjud bazaga yozilmadi.");
}

// Publish only completed files. An existing destination is never replaced.
async function publish(path, create) {
  const target = resolve(path);
  mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
  const temp = target + "." + randomUUID() + ".tmp";
  writeFileSync(temp, "", { flag: "wx", mode: 0o600 });
  try {
    await create(temp);
    for (const suffix of ["-wal", "-shm", "-journal"]) {
      check(!existsSync(target + suffix), "Manzilda SQLite yordamchi fayli mavjud");
    }
    linkSync(temp, target);
    console.log(target);
  } finally {
    unlinkSync(temp);
  }
}

async function saveBackup(source, target) {
  await publish(target, async (temp) => {
    const db = new DatabaseSync(source, { readOnly: true });
    try {
      await backup(db, temp);
    } finally {
      db.close();
    }
    report(snapshot(temp));
  });
}

function validate(data) {
  check(data && Object.keys(data).join() === Object.keys(tables).join(), "Jadval tarkibi mos emas");
  for (const [name, fields] of Object.entries(tables)) {
    check(Array.isArray(data[name]), "Jadval formati noto‘g‘ri");
    for (const row of data[name]) {
      check(row && Object.keys(row).join(" ") === fields, "Yozuv tarkibi mos emas: " + name);
    }
  }
  // Refuse credential-like fields even inside JSON stored as text.
  const text = JSON.stringify(data).replaceAll("\\", "");
  check(
    !/["?&](?:password|passwd|secret|(?:access_|refresh_)?token|session(?:_id)?|api[_-]?key|authorization|cookie)[" ]*[:=]|bearer\s+[\w.-]+|scrypt\$|https?:\/\/[^/\s"]+@/i.test(
      text,
    ),
    "Ehtimoliy maxfiy qiymat topildi. Kontentni tekshiring.",
  );
}

function restore(path, data) {
  const db = new DatabaseSync(path);
  try {
    db.exec(
      "PRAGMA foreign_keys=ON; BEGIN IMMEDIATE; CREATE TABLE president_migrations (version INTEGER PRIMARY KEY) STRICT",
    );
    migrations.forEach((file, index) => {
      db.exec(readFileSync(new URL("../database/president-water/" + file + ".sql", import.meta.url), "utf8"));
      db.prepare("INSERT INTO president_migrations VALUES (?)").run(index + 1);
    });
    for (const [name, fields] of Object.entries(tables)) {
      const columns = fields.split(" ");
      const drafts = name === "editor_drafts";
      const names = drafts ? [...columns, "changed_by"] : columns;
      const insert = db.prepare(
        "INSERT INTO president_" + name + " (" + names.join() + ") VALUES (" + names.map(() => "?").join() + ")",
      );
      for (const row of data[name]) {
        const values = columns.map((key) => row[key]);
        if (drafts) values.push("import");
        insert.run(...values);
      }
    }
    same(data, inspect(db));
    db.exec("COMMIT");
  } finally {
    db.close();
  }
}

async function run([command, first, second, ...extra]) {
  const source = presidentDatabasePath();
  const stamp = new Date().toISOString().replaceAll(":", "-");
  check(!extra.length, "Ortiqcha parametr");
  if (command === "backup" && !first) {
    return saveBackup(source, ".data/backups/president-" + stamp + ".sqlite");
  }
  if (command === "export" && !second) {
    const data = snapshot(first || source);
    validate(data);
    const bundle = { format, sha256: hash(data), data };
    await publish(".data/exports/president-" + stamp + ".json", (temp) =>
      writeFileSync(temp, JSON.stringify(bundle) + "\n", { flush: true }),
    );
    report(data);
    return;
  }
  if (command === "verify" && first && !second) {
    const data = snapshot(first);
    same(snapshot(source), data);
    report(data);
    return;
  }
  check(command === "import" && first && second, "import <export.json> <new.sqlite> yoki verify <restored.sqlite>");
  const bundle = JSON.parse(readFileSync(first, "utf8"));
  check(
    [format, legacy].includes(bundle.format) && bundle.sha256 === hash(bundle.data),
    "Eksport formati yoki SHA-256 mos emas",
  );
  const data = bundle.data;
  if (bundle.format === legacy && !Object.hasOwn(data, "translations")) data.translations = [];
  validate(data);
  check(/\.sqlite$/i.test(second), "Yangi .sqlite faylini ko‘rsating");
  if (existsSync(second)) {
    same(data, snapshot(second));
    console.log("Bir xil kontent mavjud. Yozilmadi.");
  } else {
    await publish(second, (temp) => restore(temp, data));
  }
  report(data);
}

run(process.argv.slice(2)).catch((error) => {
  console.error(error.code || error.message);
  process.exitCode = 1;
});
