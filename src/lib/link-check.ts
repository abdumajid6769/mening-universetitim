import { Resolver } from "node:dns/promises";
import { isIPv4 } from "node:net";
import { request } from "node:https";
const hosts = new Set([
  "president.uz",
  "www.president.uz",
  "lex.uz",
  "www.lex.uz",
  "water.gov.uz",
  "gov.uz",
  "api-portal.gov.uz",
  "stat.uz",
  "www.stat.uz",
  "cawater-info.net",
  "www.cawater-info.net",
  "worldbank.org",
  "www.worldbank.org",
  "adb.org",
  "www.adb.org",
  "www.fao.org",
  "fao.org",
  "www.undp.org",
  "undp.org",
]);
export function allowedLink(raw: string) {
  if (!URL.canParse(raw) || raw.length > 1500 || /[\s\\]/.test(raw)) return false;
  const url = new URL(raw);
  return url.protocol === "https:" && !url.username && !url.password && !url.port && hosts.has(url.hostname);
}
export function publicV4(address: string) {
  if (!isIPv4(address)) return false;
  const [a, b, c] = address.split(".").map(Number);
  return !(
    [0, 10, 127].includes(a) ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}
export function classifyHTTP(code: number) {
  if (code >= 200 && code < 300) return "ok";
  if ([301, 302, 303, 307, 308].includes(code)) return "redirect";
  return [404, 410].includes(code) ? "broken" : "unknown";
}
export async function probe(raw: string): Promise<string> {
  if (!allowedLink(raw)) return "unknown";
  const url = new URL(raw);
  try {
    const addresses = await new Resolver({ timeout: 1800, tries: 1 }).resolve4(url.hostname);
    if (!addresses.length || !addresses.every(publicV4)) return "unknown";
    // Connect to the validated address, preserving TLS and HTTP host verification.
    return await new Promise<string>((resolve) => {
      const req = request(
        {
          hostname: addresses[0],
          servername: url.hostname,
          headers: { Host: url.hostname },
          path: url.pathname + url.search,
          method: "HEAD",
          agent: false,
          signal: AbortSignal.timeout(4000),
          maxHeaderSize: 16384,
        },
        (res) => {
          resolve(classifyHTTP(res.statusCode || 0));
          res.destroy();
        },
      );
      req.on("error", () => resolve("unknown"));
      req.end();
    });
  } catch {
    return "unknown";
  }
}
