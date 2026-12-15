import { createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

type Fields = Record<string, string>;
type Item = { entity: string; key: string; hash: string; fields: Fields };
const specs = [
  ["profile", "id", "biography"],
  ["reform", "id", "content"],
  ["document", "reform_id", "content"],
  ["metric", "id", "content"],
  ["source", "url", ""],
] as const;
const fixed = new Set([
  "publishedFiles",
  "cover",
  "attachments",
  "id",
  "topics",
  "kind",
  "classification",
  "referenceNumber",
  "number",
  "date",
  "birthDate",
  "sourceUrl",
  "currentUrl",
]);
function flatten(value: unknown, fields: Fields, path = "") {
  if (typeof value === "string") fields[path] = value;
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if (!fixed.has(key)) flatten(child, fields, path ? path + "." + key : key);
    }
  }
}

export function originals(db: DatabaseSync) {
  const items: Item[] = [];
  for (const [entity, id, column] of specs) {
    const table = entity === "profile" ? entity : entity + "s";
    for (const row of db
      .prepare("SELECT * FROM president_" + table + (entity === "profile" ? "" : " WHERE archived=0"))
      .all()) {
      const fields: Fields = {};
      if (column) flatten(JSON.parse(String(row[column])), fields);
      for (const name of ["region", "methodology", "label", "name"]) if (row[name]) fields[name] = String(row[name]);
      // Exclude administrative coverage updates from the biography fingerprint.
      const hash = createHash("sha256")
        .update(JSON.stringify({ ...row, coverage: undefined }))
        .digest("hex");
      items.push({ entity, key: String(row[id]), fields, hash });
    }
  }
  return items;
}

type Row = {
  entity: string;
  record_key: string;
  source_hash: string;
  content: string;
  revision: number;
  state: string;
  live_hash: string | null;
  live_content: string | null;
};
function rows(db: DatabaseSync, locale: string) {
  if (!db.prepare("SELECT 1 FROM president_migrations WHERE version=5").get()) return new Map<string, Row>();
  const all = db.prepare("SELECT * FROM president_translations WHERE locale=?").all(locale) as Row[];
  return new Map(all.map((row) => [row.entity + ":" + row.record_key, row]));
}
export function translationList(db: DatabaseSync, locale: string) {
  const saved = rows(db, locale);
  const items = originals(db);
  const published = new Set(items.map((i) => i.entity + ":" + i.key));
  if (db.prepare("SELECT 1 FROM president_migrations WHERE version=7").get()) {
    for (const draft of db.prepare("SELECT * FROM president_editor_drafts WHERE state IN ('draft','reviewed')").all()) {
      const entity = String(draft.entity),
        key = String(draft.record_key);
      if (published.has(entity + ":" + key)) continue;
      const raw = JSON.parse(String(draft.content)),
        fields: Fields = {};
      for (const name of [
        "title",
        "summary",
        "region",
        "issue",
        "action",
        "outcome",
        "body",
        "plan",
        "work",
        "label",
        "name",
        "period",
        "scope",
        "methodology",
        "unit",
        "status",
      ]) {
        if (raw[name])
          fields[["issue", "action", "outcome", "body", "plan", "work"].includes(name) ? "details." + name : name] =
            raw[name];
      }
      items.push({ entity, key, fields, hash: createHash("sha256").update(String(draft.content)).digest("hex") });
    }
  }
  return items.map((item) => {
    const row = saved.get(item.entity + ":" + item.key);
    return {
      ...item,
      originalLive: published.has(item.entity + ":" + item.key),
      revision: row?.revision ?? 0,
      data: row ? (JSON.parse(row.content) as Fields) : {},
      state: !row ? "missing" : row.source_hash !== item.hash ? "stale" : row.state,
      live: row?.live_hash === item.hash,
    };
  });
}

export function checkTranslation(fields: Fields, data: Fields) {
  const numbers = (s: string) =>
    s
      .match(/[0-9]+/g)
      ?.sort()
      .join() ?? "";
  return Object.entries(fields).every(([key, value]) => {
    const text = data[key];
    return (
      text?.trim() &&
      numbers(text) === numbers(value) &&
      (value.match(/(?:PF|PQ|O‘RQ)-\d+|A\/RES\/[\d/]+/g) ?? []).every((code) => text.includes(code))
    );
  });
}

export function changeTranslation(
  db: DatabaseSync,
  input: Record<string, unknown>,
  audit?: (previous: unknown, next: unknown) => void,
) {
  const { locale, entity, key, operation, revision, hash } = input;
  if (locale !== "ru" && locale !== "en") return false;
  db.exec("BEGIN IMMEDIATE");
  try {
    const current = translationList(db, locale).find((item) => item.entity === entity && item.key === key);
    if (!current || current.revision !== revision || current.hash !== hash) return false;
    let data = current.data;
    let state: string;
    if (operation === "save") {
      const values = input.data as Fields;
      if (!values || typeof values !== "object") return false;
      data = {};
      for (const field of Object.keys(current.fields)) {
        const value = values[field] ?? "";
        if (typeof value !== "string" || value.length > 8000) return false;
        data[field] = value.trim();
      }
      state = "draft";
    } else {
      if (!current.originalLive || !checkTranslation(current.fields, data)) return false;
      if (operation === "verify" && current.state === "draft") state = "reviewed";
      else if (operation === "publish" && current.state === "reviewed") state = "published";
      else return false;
    }
    db.prepare(
      `INSERT INTO president_translations(entity,record_key,locale,source_hash,content,state,revision)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(entity,record_key,locale) DO UPDATE SET
      source_hash=excluded.source_hash, content=excluded.content, state=excluded.state, revision=excluded.revision,
      live_hash=CASE WHEN excluded.state='published' THEN excluded.source_hash ELSE live_hash END,
      live_content=CASE WHEN excluded.state='published' THEN excluded.content ELSE live_content END`,
    ).run(current.entity, current.key, locale, current.hash, JSON.stringify(data), state, current.revision + 1);
    audit?.(current, { data, state, revision: current.revision + 1 });
    db.exec("COMMIT");
    return true;
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK");
  }
}

export function translator(db: DatabaseSync, locale: string, missing: string) {
  const saved = rows(db, locale);
  const items = new Map(originals(db).map((item) => [item.entity + ":" + item.key, item]));
  return function apply(entity: string, key: string, target: object) {
    const id = entity + ":" + key;
    const item = items.get(id);
    const row = saved.get(id);
    if (!item) return;
    const data: Fields = row?.live_hash === item.hash && row.live_content ? JSON.parse(row.live_content) : {};
    for (const path of Object.keys(item.fields)) {
      const parts = path.split(".");
      const last = parts.pop()!;
      let ref = target as Record<string, unknown>;
      for (const part of parts) {
        if (!Object.hasOwn(ref, part)) {
          ref = {};
          break;
        }
        ref = ref[part] as Record<string, unknown>;
      }
      if (Object.hasOwn(ref, last)) ref[last] = data[path] || missing;
    }
  };
}
