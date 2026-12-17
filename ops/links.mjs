// Availability of already registered sources only. No publication or editorial writes.
import { DatabaseSync } from "node:sqlite";
import { probe } from "../src/lib/link-check.ts";
import { setTimeout as wait } from "node:timers/promises";
if (!process.env.PRESIDENT_DB_PATH) throw Error("Database required");
const db = new DatabaseSync(process.env.PRESIDENT_DB_PATH, { readOnly: true });
const sources = db
  .prepare(
    "SELECT url FROM president_sources WHERE archived=0 AND verification='verified' ORDER BY url",
  )
  .all();
db.close();
const counts = {};
for (const { url } of sources) {
  const result = await probe(url);
  counts[result] = (counts[result] || 0) + 1;
  console.log(new URL(url).hostname, result);
  await wait(800);
}
console.log(JSON.stringify(counts));
if (!sources.length || counts.broken || counts.unknown) process.exitCode = 1;
