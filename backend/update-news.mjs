import { readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { newsSources, normalizeArticles, normalizeSnapshot, parseUniversityNews } from "./news-feed.mjs";
import { newsSnapshot } from "./site-config.mjs";

const temporaryFile = fileURLToPath(newsSnapshot) + ".tmp";
const publishedFeed = "https://abdumajid6769.github.io/mening-universetitim/news-feed.json";
const governmentFeed = "https://api-portal.gov.uz/authorities/news/get-news-by-condition?limit=9";

async function fetchText(url, headers) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.text();
  if (body.length > 1_000_000) throw new Error("Unexpected response size");
  return body;
}

async function loadNews(source) {
  if (!source.code) return parseUniversityNews(await fetchText(source.page));
  const government = JSON.parse(await fetchText(governmentFeed, { code: source.code, language: "oz" }));
  return government.data.map((record) => ({
    id: record.id,
    title: record.title,
    date: record.date?.slice(0, 10),
    image: record.anons_image,
  }));
}

const local = normalizeSnapshot(JSON.parse(await readFile(newsSnapshot, "utf8")));
const previous = process.argv.includes("--use-published-cache")
  ? await fetchText(publishedFeed).then(JSON.parse).then(normalizeSnapshot).catch(() => ({}))
  : {};
const now = new Date().toISOString();
const results = await Promise.all(newsSources.map(async (source) => {
  const localSource = local[source.id];
  const publishedSource = previous[source.id];
  const saved = (publishedSource?.checkedAt ?? "") > (localSource?.checkedAt ?? "") ? publishedSource : localSource;
  try {
    const latest = normalizeArticles(await loadNews(source), source);
    if (!latest.length) throw new Error("No valid articles returned");
    console.log(`${source.id}: ${latest.length} articles checked`);
    return [source.id, { checkedAt: now, items: normalizeArticles([...latest, ...(saved?.items ?? [])], source) }];
  } catch (error) {
    console.warn(`${source.id}: ${error.message}. ${saved ? "Keeping the previous articles." : "No saved articles."}`);
    return [source.id, saved];
  }
}));

const snapshot = Object.fromEntries(results.filter(([, value]) => value));
if (!Object.keys(snapshot).length) throw new Error("No current or saved news is available");
await writeFile(temporaryFile, JSON.stringify(snapshot, null, 2) + "\n");
await rename(temporaryFile, newsSnapshot);
