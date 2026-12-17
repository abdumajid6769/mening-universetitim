import regions from "../../public/maps/uzbekistan/adm1-v1/regions.json" with { type: "json" };
export { regions };
export type Language = "uz" | "ru" | "en";
export const slug = (id: string) => (id === "samarqand" ? "samarkand" : id);
export function areaBySlug(key: string) {
  return regions.find((r) => r.id === key || slug(r.id) === key);
}
export const layers = ["count", "drinking", "drainage", "saving", "lining", "irrigation", "pumps", "investment", "projects"] as const;
export const stages = ["initiative", "plan", "ongoing", "completed", "result", "unknown"];
export const objects = ["reservoir", "canal", "station", "project", "technology"];
export type AtlasFields = Record<string, string>;
export const defaults: AtlasFields = {
  area: "",
  event: "",
  layer: "projects",
  stage: "unknown",
  source: "",
  citation: "",
  issued: "",
  date: "",
  object: "",
  lat: "",
  lon: "",
  year: "",
  mode: "",
  value: "",
  unit: "",
  uz: "",
  ru: "",
  en: "",
  method_uz: "",
  method_ru: "",
  method_en: "",
};
export type EventItem = {
  id: string;
  date: string;
  title: string;
  summary: string;
  kind: string;
  topics: string[];
  areas: string[];
  source: string;
  checked: string;
  document?: { title: string; number: string; url: string };
};
export type Entry = {
  id: string;
  event: string;
  area: string;
  region: string;
  layer: string;
  stage: string;
  year: string;
  mode: string;
  value: number | null;
  unit: string;
  label: string;
  method: string;
  period: string;
  source: string;
  checked: string;
  issued?: string;
  series: string;
  object: string;
  point?: number[];
};
export type AtlasData = { events: EventItem[]; entries: Entry[] };
export function selectData(data: AtlasData, q: URLSearchParams) {
  const year = q.get("year"),
    topic = q.get("topic"),
    kind = q.get("kind"),
    stage = q.get("stage"),
    mode = q.get("mode"),
    metric = q.get("metric"),
    layer = q.get("layer");
  const thematic = layer && layer !== "count";
  const pool = data.events.filter((e) => (!topic || e.topics.includes(topic)) && (!kind || e.kind === kind));
  const ids = new Set(pool.map((e) => e.id));
  const entries = data.entries.filter(
    (m) =>
      (!m.event ? !kind && !topic : ids.has(m.event)) &&
      (!thematic || m.layer === layer) &&
      (!year || m.year === year) &&
      (!stage || m.stage === stage) &&
      (!mode || m.mode === mode) &&
      (!metric || m.series === metric),
  );
  const linked = new Set(entries.map((m) => m.event));
  const events = pool.filter((e) =>
    thematic || stage || mode || metric ? linked.has(e.id) : !year || e.date.startsWith(year) || linked.has(e.id),
  );
  return { entries, events };
}
export function regional(data: AtlasData, id: string, strict = false) {
  const entries = data.entries.filter((r) => r.area === id);
  const linked = new Set(entries.map((m) => m.event));
  return { entries, events: data.events.filter((e) => linked.has(e.id) || (!strict && e.areas.includes(id))) };
}
export function equivalent(a: Entry, b: Entry) {
  return (
    a.series === b.series &&
    a.unit === b.unit &&
    a.method === b.method &&
    a.year === b.year &&
    a.period === b.period &&
    a.mode === b.mode &&
    a.layer === b.layer
  );
}
export function comparable(rows: Entry[]) {
  const values = rows.filter((r) => r.area && r.value !== null);
  return values.length &&
    values.every((r) => r.method && r.period && r.year && r.unit && equivalent(r, values[0])) &&
    new Set(values.map((r) => r.area)).size === values.length
    ? values
    : [];
}
export function csvCell(value: unknown) {
  const raw = String(value ?? "");
  return '"' + (/^[\s]*[=+@-]|^[\t\r\n]/.test(raw) ? "'" : "") + raw.replaceAll('"', '""') + '"';
}
