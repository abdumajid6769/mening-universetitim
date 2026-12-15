import { mediaStorage } from "@/lib/media-storage";
import { accessPresidentDatabase } from "@/lib/president-water-db";
import { usage } from "@/lib/cms";
import { editorConfiguration, validEditor } from "@/lib/president-water-auth";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{64}$/.test(id)) return new Response(null, { status: 404 });
  const config = editorConfiguration();
  return accessPresidentDatabase((db) => {
    if (!(config && validEditor(req, config)) && !usage(db, id).length) return new Response(null, { status: 404 });
    const file = mediaStorage.get(db, id);
    if (!file) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": String(file.mime),
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  });
}
