import type { DatabaseSync } from "node:sqlite";
import { accessPresidentDatabase } from "./president-water-db";

export type Fields = Record<string, string>;
export function configuration(db: DatabaseSync, name: string) {
  const row = db.prepare("SELECT * FROM president_config WHERE name=?").get(name);
  if (!row) throw Error("config");
  return {
    data: JSON.parse(String(row.draft)) as Fields,
    live: JSON.parse(String(row.live)) as Fields,
    state: String(row.state),
    revision: Number(row.revision),
  };
}
export function published(name: string) {
  return accessPresidentDatabase((db) => configuration(db, name).live);
}
export function logChange(
  db: DatabaseSync,
  entity: string,
  key: string,
  actor: string,
  reason: string,
  previous: unknown,
  next: unknown,
) {
  db.prepare(
    "INSERT INTO president_history(entity,record_key,actor,created,reason,previous,next) VALUES(?,?,?,?,?,?,?)",
  ).run(
    entity,
    key,
    actor,
    new Date().toISOString(),
    reason.replace(/ · $/, "").slice(0, 500),
    JSON.stringify(previous),
    JSON.stringify(next),
  );
}
export function usage(db: DatabaseSync, id: string) {
  const path = "$.cover";
  return db
    .prepare(
      `SELECT id FROM president_reforms WHERE archived=0 AND (json_extract(content,?)=? OR instr(','||json_extract(content,'$.attachments')||',',','||?||',')>0)
 UNION SELECT name FROM president_config WHERE name='settings' AND json_extract(live,'$.portrait')=?`,
    )
    .all(path, id, id, id)
    .map((r) => r.id);
}
export function domainAllowed(db: DatabaseSync, url: string) {
  if (!/^https:\/\//i.test(url) || /[\s\\]/.test(url) || !URL.canParse(url)) return false;
  const u = new URL(url);
  return (
    u.protocol === "https:" &&
    !u.port &&
    !u.username &&
    !u.password &&
    configuration(db, "settings").live.domains.split(",").includes(u.hostname)
  );
}
