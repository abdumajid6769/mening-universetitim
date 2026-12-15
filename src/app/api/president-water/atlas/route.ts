import { atlas } from "@/lib/atlas";
import { atlasText } from "@/lib/atlas-text";
import { selectData, regional, csvCell, areaBySlug } from "@/lib/atlas-model";
export function GET(req: Request) {
  const q = new URL(req.url).searchParams,
    l = q.get("locale") || "uz";
  if (l !== "uz" && l !== "ru" && l !== "en") return new Response(null, { status: 400 });
  const all = selectData(atlas(l), q),
    id = q.get("region");
  const data = id
    ? regional(
        all,
        areaBySlug(id)?.id || "invalid",
        ["metric", "mode", "stage"].some((k) => !!q.get(k)) || (!!q.get("layer") && q.get("layer") !== "count"),
      )
    : all;
  const headers = { "Cache-Control": "no-store" };
  if (q.get("format") !== "csv") return Response.json(data, { headers });
  const t = atlasText(l);
  const rows = [
    [t.metric, t.region, t.year, t.period, t.value, t.unit, t.mode, t.method, t.source, t.checked],
    ...data.entries
      .filter((m) => m.value !== null)
      .map((m) => [m.label, m.region, m.year, m.period, m.value, m.unit, t[m.mode], m.method, m.source, m.checked]),
  ];
  return new Response("\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n"), {
    headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=water-" + l + ".csv",
    },
  });
}
