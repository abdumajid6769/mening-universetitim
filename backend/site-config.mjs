import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

export const frontendPublic = new URL("../frontend/public/", import.meta.url);
export const buildOutput = process.env.SITE_OUTPUT_DIR
  ? pathToFileURL(resolve(process.env.SITE_OUTPUT_DIR) + sep)
  : frontendPublic;
export const newsSnapshot = process.env.NEWS_SNAPSHOT_FILE
  ? pathToFileURL(resolve(process.env.NEWS_SNAPSHOT_FILE))
  : new URL("./data/news-feed.json", import.meta.url);

export function getSiteUrl(value = "https://abdumajid6769.github.io/mening-universetitim/") {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("SITE_URL must be an HTTP(S) address without credentials, a query, or a fragment");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}
