import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { accessPresidentDatabase } from "./president-water-db";

const seconds = 8 * 60 * 60;
const loginWindow = 10 * 60 * 1000;
export const editorCookieName = "president_editor_session";

function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }

export function editorConfiguration() {
  const username = process.env.PRESIDENT_EDITOR_NAME?.trim();
  const secret = process.env.PRESIDENT_EDITOR_PASSWORD_HASH?.trim();
  const configuredOrigin = process.env.PRESIDENT_EDITOR_ORIGIN?.trim();
  const match = secret?.match(/^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/);
  if (!username || !match) return null;
  if (!configuredOrigin) {
    if (process.env.NODE_ENV === "production") return null;
    return { username, salt: match[1], hash: match[2], version: digest(`${username}\0${secret}`), origin: null };
  }
  try {
    const url = new URL(configuredOrigin);
    if (configuredOrigin !== url.origin || (url.protocol !== "https:" && !isLoopback(url))) return null;
    return { username, salt: match[1], hash: match[2], version: digest(`${username}\0${secret}`), origin: url.origin };
  } catch { return null; }
}

function isLoopback(url: URL) { return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname); }

export function editorOrigin(request: Request, config: NonNullable<ReturnType<typeof editorConfiguration>>) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return null;
  const url = new URL(request.url);
  const origin = config.origin ?? (isLoopback(url) ? url.origin : null);
  return origin && request.headers.get("origin") === origin ? origin : null;
}

function sessionToken(request: Request) {
  const cookie = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${editorCookieName}=`));
  return cookie?.slice(editorCookieName.length + 1);
}

function checkedToken(token: string | undefined) {
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export function validEditorCookie(value: string | undefined, config: NonNullable<ReturnType<typeof editorConfiguration>>) {
  const token = checkedToken(value);
  return !!token && accessPresidentDatabase((db) => !!db.prepare(
    "SELECT 1 FROM president_editor_sessions WHERE token_hash = ? AND credential_version = ? AND expires_at > ?",
  ).get(digest(token), config.version, Date.now()));
}

export function validEditor(request: Request, config: NonNullable<ReturnType<typeof editorConfiguration>>) {
  return validEditorCookie(sessionToken(request), config);
}

export async function authenticateEditor(username: string, password: string, config: NonNullable<ReturnType<typeof editorConfiguration>>) {
  const now = Date.now();
  const accepted = accessPresidentDatabase((db) => db.prepare(`
    INSERT INTO president_editor_attempts VALUES (1, ?, 1)
    ON CONFLICT(id) DO UPDATE SET
      attempts = CASE WHEN window_start <= ? THEN 1 ELSE attempts + 1 END,
      window_start = CASE WHEN window_start <= ? THEN excluded.window_start ELSE window_start END
    WHERE window_start <= ? OR attempts < 10 RETURNING attempts
  `).get(now, now - loginWindow, now - loginWindow, now - loginWindow), true);
  if (!accepted) return { status: "limited" } as const;

  const key = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, config.salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, result) => error ? reject(error) : resolve(result));
  });
  if (!timingSafeEqual(key, Buffer.from(config.hash, "hex")) || username !== config.username) return { status: "invalid" } as const;

  const token = randomBytes(32).toString("hex");
  accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    db.prepare("DELETE FROM president_editor_sessions WHERE expires_at <= ? OR credential_version <> ?").run(now, config.version);
    db.prepare("INSERT INTO president_editor_sessions VALUES (?, ?, ?)").run(digest(token), config.version, now + seconds * 1000);
    db.exec("DELETE FROM president_editor_attempts; COMMIT");
  }, true);
  return { status: "ok", token } as const;
}

export function endEditorSession(request: Request) {
  const token = checkedToken(sessionToken(request));
  if (token) accessPresidentDatabase((db) => db.prepare("DELETE FROM president_editor_sessions WHERE token_hash = ?").run(digest(token)), true);
}

export function editorCookies(origin: string, token = "") {
  const security = `HttpOnly; SameSite=Strict${origin.startsWith("https:") ? "; Secure" : ""}`;
  const headers = new Headers();
  headers.append("Set-Cookie", `${editorCookieName}=; ${security}; Path=/api/president-water/editor; Max-Age=0`);
  headers.append("Set-Cookie", `${editorCookieName}=${token}; ${security}; Path=/; Max-Age=${token ? seconds : 0}`);
  return headers;
}
