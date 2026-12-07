import express from "express";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { frontendPublic, getSiteUrl } from "./site-config.mjs";

const runFile = promisify(execFile);
const refreshInterval = 6 * 60 * 60 * 1000;
const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? "0.0.0.0";
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535");
}
const siteUrl = getSiteUrl(process.env.SITE_URL ?? `http://localhost:${port}/`);
const workspace = await mkdtempDisposable(join(tmpdir(), "suv-ufqi-"));
const snapshot = join(workspace.path, "news-feed.json");
const outputs = [join(workspace.path, "pages-a"), join(workspace.path, "pages-b")];
const shutdown = new AbortController();
const app = express();
app.set("env", process.env.NODE_ENV ?? "production");
app.disable("x-powered-by");

async function run(script, args = [], output) {
  const result = await runFile(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...args], {
    env: {
      ...process.env,
      SITE_URL: siteUrl.href,
      SITE_OUTPUT_DIR: output ?? outputs[0],
      NEWS_SNAPSHOT_FILE: snapshot,
    },
    signal: shutdown.signal,
  });
  if (result.stderr.trim()) console.warn(result.stderr.trim());
  return result.stdout.trim();
}

const content = express.Router();
let active = 0;
let servePages = express.static(outputs[active]);
content.use((request, response, next) => servePages(request, response, next));
content.use(express.static(fileURLToPath(frontendPublic)));
app.use(siteUrl.pathname, content);

let server;
try {
  await copyFile(new URL("./data/news-feed.json", import.meta.url), snapshot);
  await run("build.mjs");
  server = app.listen(port, host);
  await once(server, "listening");
} catch (error) {
  await workspace.remove();
  throw error;
}
console.log(`Suv Ufqi listening on ${host}:${port}${siteUrl.pathname}`);

let refresh;
function refreshNews() {
  if (refresh || shutdown.signal.aborted) return;
  refresh = (async () => {
    const next = 1 - active;
    const result = await run("update-news.mjs", ["--use-published-cache"]);
    await run("build.mjs", [], outputs[next]);
    servePages = express.static(outputs[next]);
    active = next;
    console.log(result);
  })().catch((error) => {
    if (!shutdown.signal.aborted) console.error("News refresh failed. Previous pages kept.", error.message);
  }).finally(() => { refresh = undefined; });
}
const timer = setInterval(refreshNews, refreshInterval);
refreshNews();

async function stop() {
  if (shutdown.signal.aborted) return;
  clearInterval(timer);
  shutdown.abort();
  await Promise.all([
    new Promise((resolve) => server.close(resolve)),
    refresh,
  ]);
  await workspace.remove();
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => stop().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  }));
}
