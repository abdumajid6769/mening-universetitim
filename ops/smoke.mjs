import { chromium } from "playwright-core";
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { DatabaseSync, backup } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { regions, slug } from "../src/lib/atlas-model.ts";
import { translationList } from "../src/lib/water-translations.ts";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3848";
const sourcePath = process.env.PRESIDENT_DB_PATH;
assert(sourcePath, "Set PRESIDENT_DB_PATH to the isolated smoke-test database");
assert(isAbsolute(sourcePath), "PRESIDENT_DB_PATH must be an absolute path");
assert(
  existsSync(sourcePath),
  `Smoke-test database does not exist: ${sourcePath}`,
);
const canonicalSourcePath = resolve(sourcePath);
mkdirSync(".data", { recursive: true });
const path = resolve(".data", randomUUID() + ".sqlite");
const source = new DatabaseSync(canonicalSourcePath, { readOnly: true });
try {
  await backup(source, path);
} finally {
  source.close();
}
const migration = spawnSync(
  process.execPath,
  ["scripts/init-president-db.mjs"],
  {
    cwd: process.cwd(),
    env: { ...process.env, PRESIDENT_DB_PATH: path },
    encoding: "utf8",
    windowsHide: true,
  },
);
assert.equal(migration.status, 0, migration.stderr || migration.stdout);
const db = new DatabaseSync(path);
db.exec(
  "DELETE FROM president_editor_sessions; DELETE FROM president_editor_attempts",
);
const ids = db
  .prepare("SELECT id FROM president_reforms WHERE archived=0")
  .all();
const atlas = db
  .prepare(
    "SELECT id FROM president_atlas WHERE live IS NOT NULL AND state!='archived'",
  )
  .all();
const strategyIds = db
  .prepare(
    "SELECT id FROM president_strategies WHERE live IS NOT NULL AND state='published' ORDER BY id",
  )
  .all();
const paths = [
  "",
  "biography",
  "career",
  "timeline",
  "water-reforms",
  "documents",
  "statistics",
  "sources",
  "updates",
  "regions",
  "analytics",
  "search?q=PQ-250",
  "water-reforms/editor",
  "strategies",
  ...strategyIds.map((r) => "strategies/" + r.id),
  ...ids.map((r) => "water-reforms/" + r.id),
  ...regions.map((r) => "regions/" + slug(r.id)),
];
const errors = [];
const diagnostics = [];
const cancelledRequests = [];
const serverLog = resolve(".data", "smoke-server-" + randomUUID() + ".log");
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3848"],
  {
    env: {
      ...process.env,
      __NEXT_PROCESSED_ENV: "true",
      PRESIDENT_DB_PATH: path,
      PRESIDENT_EDITOR_PASSWORD_HASH: "",
      PRESIDENT_EDITOR_NAME: "",
    },
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  },
);
server.stdout.on("data", (chunk) => appendServerLog("stdout", chunk));
server.stderr.on("data", (chunk) => appendServerLog("stderr", chunk));
function appendServerLog(stream, chunk) {
  writeFileSync(serverLog, `[${stream}] ${chunk}`, { flag: "a" });
}
let browser;
let pages = 0,
  mobile = 0,
  api = 0;
try {
  await wait(1800);
  assert.equal(server.exitCode, null);
  assert(existsSync(path), `Server DB file disappeared: ${path}`);
  assert.equal(resolve(process.env.PRESIDENT_DB_PATH), canonicalSourcePath);
  console.log("smoke database", { source: canonicalSourcePath, server: path });
  assert.equal((await fetch(base + "/api/health")).status, 200);
  browser = await chromium.launch({ channel: "chrome" });
  function observe(p) {
    p.on("pageerror", (e) => {
      const detail = `pageerror ${e.name}: ${e.message}\n${e.stack ?? ""}`;
      errors.push(detail);
      diagnostics.push(detail);
    });
    p.on("response", (r) => {
      if (r.status() >= 400) {
        const detail = `HTTP ${r.status()} ${r.request().resourceType()} ${r.request().method()} ${r.url()}`;
        errors.push(detail);
        diagnostics.push(detail);
      }
    });
    p.on("requestfailed", (r) => {
      const detail = `requestfailed ${r.resourceType()} ${r.method()} ${r.url()} ${r.failure()?.errorText}`;
      diagnostics.push(detail);
      if (r.failure()?.errorText === "net::ERR_ABORTED")
        cancelledRequests.push(detail);
      errors.push(detail);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        const detail = `console ${m.text()} at ${JSON.stringify(m.location())}`;
        errors.push(detail);
        diagnostics.push(detail);
      }
    });
  }
  for (const l of ["uz", "ru", "en"]) {
    const prefix = base + "/" + l + "/";
    const pageRoutes = paths.filter(
      (route) => route !== "" && !route.startsWith("search?"),
    );
    for (let i = 0; i < pageRoutes.length; i += 5)
      await Promise.all(
        pageRoutes.slice(i, i + 5).map(async (route) => {
          const res = await fetch(prefix + route, { redirect: "follow" });
          if (res.status !== 200 || !(await res.text()).includes("<h1"))
            errors.push(l + "/" + route + " " + res.status);
          pages++;
        }),
      );
    for (const q of [
      "profile",
      "overview",
      "catalog",
      "years",
      "reforms?pageSize=50",
      "metrics?pageSize=50",
      "documents?pageSize=50",
      "sources?pageSize=50",
      "atlas",
      "atlas?format=csv",
      "reforms?q=PQ-250",
      "reforms?year=2025",
      "reforms/pq-250",
    ]) {
      const res = await fetch(
        base +
          "/api/president-water/" +
          q +
          (q.includes("?") ? "&" : "?") +
          "locale=" +
          l,
      );
      assert.equal(res.status, 200, q);
      if (q.includes("csv"))
        assert.match(res.headers.get("content-type"), /csv/);
      else {
        const a = await res.json();
        if (q === "atlas") {
          const ids = new Set(a.entries.map((v) => v.id));
          const missing = atlas.filter((r) => !ids.has(r.id));
          console.log(l, "atlas", a.entries.length, "missing", missing.length);
          if (missing.length) errors.push("missing regional data");
        }
        if (q.startsWith("reforms?")) assert(a.total > 0);
      }
      api++;
    }
    if (l !== "uz") {
      const list = translationList(db, l).filter((r) => r.originalLive);
      console.log(
        l,
        "translations",
        list.filter((r) => r.live).length,
        list.length,
      );
    }
    for (const width of [390, 768, 1440]) {
      // Resizing the previous page can start desktop prefetches just as navigation unloads it.
      const p = await browser.newPage({ viewport: { width, height: 844 } });
      observe(p);
      for (const route of [
        "",
        "regions",
        "analytics",
        "strategies",
        "water-reforms",
        "search?q=PQ-250",
        "documents",
        "water-reforms/editor",
      ]) {
        await p.goto(prefix + route, { waitUntil: "networkidle" });
        if (
          route === "strategies" &&
          db
            .prepare(
              "SELECT 1 FROM sqlite_master WHERE name='president_strategies'",
            )
            .get()
        )
          assert.equal(
            await p.locator("article").count(),
            db
              .prepare(
                "SELECT count(*) n FROM president_strategies WHERE state='published' AND live IS NOT NULL",
              )
              .get().n,
          );
        if (
          !(await p.evaluate(
            (lang) =>
              document.documentElement.lang === lang &&
              document.documentElement.scrollWidth <= innerWidth,
            l,
          ))
        )
          errors.push([l, width, route]);
        mobile++;
      }
      await p.close();
    }
  }
  console.log({ pages, mobile, api, errors });
  console.log({ diagnostics, cancelledRequests, serverLog });
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.kill();
  await wait(450);
  db.close();
  for (const file of [path, path + "-shm", path + "-wal"]) {
    try {
      unlinkSync(file);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
