import { accessPresidentDatabase } from "@/lib/president-water-db";

export const dynamic = "force-dynamic";

export function GET() {
  let ok = false;
  try {
    ok = accessPresidentDatabase((db) =>
      Boolean(
        db
          .prepare(
            "SELECT 1 FROM president_profile WHERE id=1 AND (SELECT count(*) FROM president_migrations WHERE version BETWEEN 1 AND 12)=12 AND EXISTS(SELECT 1 FROM president_reforms WHERE archived=0)",
          )
          .get(),
      ),
    );
  } catch {
    console.error("panel health: database unavailable");
  }
  return Response.json(
    { ok },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    },
  );
}
