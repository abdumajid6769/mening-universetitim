import {accessPresidentDatabase} from "@/lib/president-water-db";
import {translationList,changeTranslation} from "@/lib/water-translations";
import { authenticateEditor, editorConfiguration, editorCookies, editorOrigin, endEditorSession, validEditor } from "@/lib/president-water-auth";
import { changeEditorRecord, EditorError, editorRecord, editorRecords, editorReformChoices, editorSourceDependencies, recordKey } from "@/lib/president-water-editor";
import { editorEntities, editorStates, type EditorEntity } from "@/types/president-editor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: unknown, status = 200, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json(data, { status, headers: responseHeaders });
}

function fail(error: unknown) {
  if (error instanceof EditorError) return reply({ error: error.message }, error.status);
  return reply({ error: "Boshqaruv ma’lumotlarini olish imkoni bo‘lmadi." }, 503);
}

function entityName(value: unknown): EditorEntity {
  if (typeof value === "string" && Object.hasOwn(editorEntities, value)) return value as EditorEntity;
  throw new EditorError("Yozuv turini tanlang.");
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json" || !request.body) {
    throw new EditorError("JSON so‘rovi kerak.", 415);
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 64000) { await reader.cancel(); throw new EditorError("So‘rov hajmi juda katta.", 413); }
    chunks.push(value);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  } catch { /* Invalid JSON */ }
  throw new EditorError("JSON so‘rovi noto‘g‘ri.");
}

export function GET(request: Request) {
  try {
    const config = editorConfiguration();
    const params = new URL(request.url).searchParams;
    const entity = params.get("entity");
    const lookup = params.get("lookup");
    const authenticated = !!config && validEditor(request, config);
    if (!entity && !lookup) return reply({ enabled: !!config, authenticated });
    if (!authenticated) return reply({ error: "Muharrir sessiyasi kerak." }, 401);
    if (lookup==="translations") {
      const locale=params.get("locale");
      if(locale!=="ru" && locale!=="en") return reply({error:"Tilni tanlang."},400);
      return reply(accessPresidentDatabase(db=>translationList(db,locale)));
    }
    const key = params.get("key");
    const query = params.get("q")?.trim() ?? "";
    const state = params.get("state") ?? "";
    const year = params.get("year") ?? "";
    if (query.length > 120 || (state && !Object.hasOwn(editorStates, state)) || (year && !/^\d{4}$/.test(year))) throw new EditorError("Qidiruv filtri noto‘g‘ri.");
    if (lookup === "reforms") return reply(editorReformChoices(query, key ? recordKey("reform", key) : undefined));
    if (lookup === "source") {
      const record = editorRecord("source", recordKey("source", key));
      return reply(record ? { key: record.key, title: record.title, state: record.state } : null);
    }
    const group = entityName(entity);
    if (!key) return reply(editorRecords(group, { query, state, year }));
    const record = editorRecord(group, recordKey(group, key));
    if (record && group === "source" && params.get("view") === "links") return reply(editorSourceDependencies(record.key));
    return record ? reply(record) : reply({ error: "Yozuv topilmadi." }, 404);
  } catch (error) { return fail(error); }
}

export async function POST(request: Request) {
  try {
    const config = editorConfiguration();
    if (!config) return reply({ error: "Muharrir kirishi sozlanmagan." }, 503);
    const origin = editorOrigin(request, config);
    if (!origin) return reply({ error: "So‘rov manziliga ruxsat berilmagan." }, 403);
    const login = new URL(request.url).searchParams.get("action") === "login";
    if (!login && !validEditor(request, config)) return reply({ error: "Muharrir sessiyasi kerak." }, 401);
    const input = await readBody(request);
    if (login) {
      if (typeof input.username !== "string" || input.username.length > 100 || typeof input.password !== "string" || Buffer.byteLength(input.password) > 256) {
        return reply({ error: "Kirish ma’lumotlari noto‘g‘ri." }, 400);
      }
      const result = await authenticateEditor(input.username, input.password, config);
      if (result.status === "limited") return reply({ error: "Kirish urinishlari chegaralandi. Birozdan so‘ng urinib ko‘ring." }, 429, { "Retry-After": "600" });
      if (result.status === "invalid") return reply({ error: "Kirish ma’lumotlari noto‘g‘ri." }, 401);
      endEditorSession(request);
      return reply({ authenticated: true }, 200, editorCookies(origin, result.token));
    }
    if (input.action==="translation") {
      const ok=accessPresidentDatabase(db=>changeTranslation(db,input),true);
      return ok ? reply({ok:true}) : reply({error:"Holat, versiya, raqamlar va barcha maydonlarni tekshiring. Zarur bo‘lsa sahifani yangilang."},409);
    }
    if (input.action === "logout") {
      endEditorSession(request);
      return reply({ authenticated: false }, 200, editorCookies(origin));
    }
    if (input.action !== "save" && input.action !== "verify" && input.action !== "publish" && input.action !== "archive") throw new EditorError("Amal noto‘g‘ri.");
    const entity = entityName(input.entity);
    const key = recordKey(entity, input.key);
    if (typeof input.revision !== "number" || !Number.isSafeInteger(input.revision) || input.revision < 0) throw new EditorError("Yozuv versiyasi noto‘g‘ri.");
    return reply(changeEditorRecord(entity, key, input.action, input.revision, config.username, input.data, input.create === true));
  } catch (error) { return fail(error); }
}
