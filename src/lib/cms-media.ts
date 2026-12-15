import { mediaStorage } from "./media-storage";
import { canonicalEditorUrl } from "./president-editor-fields";
import sharp from "sharp";
import { PDFDocument, PDFDict, PDFArray, PDFName } from "pdf-lib";
import { createHash } from "node:crypto";
import { EditorError } from "./president-water-editor";
import { accessPresidentDatabase } from "./president-water-db";
import { logChange, type Fields } from "./cms";

async function normalize(bytes: Buffer) {
  if (bytes.subarray(0, 5).toString() === "%PDF-") {
    if (!/%%EOF\s*$/.test(bytes.subarray(-128).toString("latin1"))) throw Error();
    const pdf = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false });
    if (!pdf.getPageCount() || pdf.getPageCount() > 500) throw Error();
    const visited = new Set<unknown>();
    function inspect(obj: unknown) {
      if (visited.has(obj)) return;
      visited.add(obj);
      if (
        obj instanceof PDFName &&
        /^(JS|JavaScript|AA|OpenAction|Action|Launch|RichMedia|EmbeddedFiles?|Filespec|XFA|AcroForm|SubmitForm|ImportData|GoToR|URI|Sound|Movie|Annots|3D)$/i.test(
          obj.decodeText(),
        )
      )
        throw Error();
      if (obj instanceof PDFDict)
        for (const [k, v] of obj.entries()) {
          inspect(k);
          inspect(v);
        }
      if (obj instanceof PDFArray) obj.asArray().forEach(inspect);
      if (obj && typeof obj === "object" && "dict" in obj) inspect(obj.dict);
    }
    for (const [, obj] of pdf.context.enumerateIndirectObjects()) inspect(obj);
    return { mime: "application/pdf", bytes: Buffer.from(await pdf.save()) };
  }
  const img = sharp(bytes, { limitInputPixels: 24000000, failOn: "warning" });
  const meta = await img.metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format) || Number(meta.pages) > 1) throw Error();
  return {
    mime: "image/webp",
    bytes: await img
      .rotate()
      .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer(),
  };
}
export async function media(input: Record<string, unknown>, actor: string) {
  const data: Fields = {};
  for (const k of ["title", "author", "source", "license", "uz", "ru", "en"]) {
    const v = (input.data as Fields)?.[k];
    if (typeof v !== "string" || v.length > 500) throw new EditorError("Media tavsifini tekshiring.");
    data[k] = v.trim();
  }
  if (!data.title || (data.source && !canonicalEditorUrl(data.source)))
    throw new EditorError("Tavsif va HTTPS manbasini tekshiring.");
  let file: Awaited<ReturnType<typeof normalize>> | undefined;
  if (!input.id) {
    const bytes = Buffer.from(String(input.payload), "base64");
    if (!bytes.length || bytes.length > 5242880) throw new EditorError("Fayl chegarasi 5 MB.");
    try {
      file = await normalize(bytes);
    } catch {
      throw new EditorError("Format noto‘g‘ri yoki fayl xavfsiz emas.");
    }
  }
  const id = file ? createHash("sha256").update(file.bytes).digest("hex") : String(input.id);
  return accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    const old = db.prepare("SELECT metadata,revision FROM president_media WHERE id=?").get(id);
    if (file && !old) mediaStorage.put(db, id, file, data);
    else if (!file && old && old.revision === input.revision)
      db.prepare("UPDATE president_media SET metadata=?,revision=revision+1 WHERE id=?").run(JSON.stringify(data), id);
    else throw new EditorError("Fayl mavjud yoki versiya yangilangan.", 409);
    logChange(
      db,
      "media",
      id,
      actor,
      String(input.reason || "Media"),
      old ? { data: JSON.parse(String(old.metadata)) } : null,
      { data },
    );
    db.exec("COMMIT");
    return { id };
  }, true);
}
