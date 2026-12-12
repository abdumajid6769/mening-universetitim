import { waterReform } from "@/lib/president-water-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  return waterReform((await context.params).id,new URL(_request.url).searchParams.get("locale"));
}
