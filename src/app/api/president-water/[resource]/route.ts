import { waterResource } from "@/lib/president-water-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  return waterResource(request, (await context.params).resource);
}
