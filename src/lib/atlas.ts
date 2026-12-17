import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { domainAllowed, logChange } from "./cms";
import { EditorError } from "./president-water-editor";
import { accessPresidentDatabase, getReforms, getMetrics } from "./president-water-db";
import { localizedWater } from "./localized-water";
import {
  regions,
  defaults,
  layers,
  stages,
  objects,
  type AtlasFields,
  type Language,
  type AtlasData,
  type Entry,
} from "./atlas-model";
import { atlasUnit } from "./atlas-text";
import { metricUnits } from "./president-editor-fields";

type Ring = number[][];
type Shape = {
  id: string;
  geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
};
function polygons({ geometry: g }: Shape) {
  return g.type === "Polygon" ? [g.coordinates] : g.coordinates;
}
function inRing(r: Ring, x: number, y: number) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i],
      [c, d] = r[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}
export function project(area: string, x: number, y: number) {
  const shapes: Shape[] = JSON.parse(
    readFileSync(join(process.cwd(), "public/maps/uzbekistan/adm1-v1/boundaries.geojson"), "utf8"),
  ).features;
  const shape = shapes.find((r) => r.id === area);
  if (
    !shape ||
    !polygons(shape).some(([outer, ...holes]) => inRing(outer, x, y) && !holes.some((r) => inRing(r, x, y)))
  )
    throw new EditorError("Koordinata hududga mos emas.");
  const points = shapes.flatMap((s) => polygons(s).flat(2));
  const cos = Math.cos((41.5 * Math.PI) / 180),
    xs = points.map((p) => p[0] * cos),
    ys = points.map((p) => -p[1]);
  const left = Math.min(...xs),
    top = Math.min(...ys),
    w = Math.max(...xs) - left,
    h = Math.max(...ys) - top;
  const scale = Math.min(928 / w, 608 / h);
  return [(960 - w * scale) / 2 + (x * cos - left) * scale, (640 - h * scale) / 2 + (-y - top) * scale];
}
function validate(db: DatabaseSync, d: AtlasFields) {
  if (!regions.some((r) => r.id === d.area) || !layers.slice(1).some((l) => l === d.layer) || !stages.includes(d.stage))
    throw new EditorError("Hudud yoki qatlam noto‘g‘ri.");
  if (
    !domainAllowed(db, d.source) ||
    !db
      .prepare(
        "SELECT 1 FROM president_sources WHERE url=? AND archived=0 AND verification='verified' AND checked_at IS NOT NULL",
      )
      .get(d.source)
  )
    throw new EditorError("Nashrdagi manbani tanlang.");
  const event = db.prepare("SELECT date FROM president_reforms WHERE id=? AND archived=0").get(d.event);
  if (
    !event ||
    !/^\d{4}-\d\d-\d\d$/.test(d.date) ||
    !Number.isFinite(Date.parse(d.date)) ||
    new Date(d.date).toISOString().slice(0, 10) !== d.date ||
    d.date > new Date().toISOString().slice(0, 10) ||
    d.date < String(event.date)
  )
    throw new EditorError("Sana yoki islohot noto‘g‘ri.");
  if (!d.uz || !d.ru || !d.en || !/^20\d\d$/.test(d.year) || +d.year < 2016)
    throw new EditorError("Yil va uch tildagi nom kerak.");
  if (d.object || d.lon || d.lat) {
    if (!objects.includes(d.object) || !/^\d{2}(\.\d{1,9})?$/.test(d.lon) || !/^\d{2}(\.\d{1,9})?$/.test(d.lat))
      throw new EditorError("Rasmiy koordinata kerak.");
    project(d.area, +d.lon, +d.lat);
  }
  if (d.value || d.unit || d.mode) {
    if (
      !["target", "result"].includes(d.mode) ||
      !/^\d{1,12}(\.\d{1,6})?$/.test(d.value) ||
      !metricUnits.some((u) => u === d.unit) ||
      !d.method_uz ||
      !d.method_ru ||
      !d.method_en ||
      (d.unit === "%" && +d.value > 100) ||
      (d.unit === "ta" && !Number.isInteger(+d.value))
    )
      throw new EditorError("Qiymat, birlik, davr yoki usul noto‘g‘ri.");
    if (
      (d.mode === "result" && (d.year + "-12-31" > d.date || !["completed", "result"].includes(d.stage))) ||
      (d.mode === "target" && d.stage !== "plan")
    )
      throw new EditorError("Reja va natija holatini tekshiring.");
  }
}
export function atlasAdmin() {
  return accessPresidentDatabase((db) => ({
    rows: db
      .prepare("SELECT id,draft,state,revision FROM president_atlas ORDER BY rowid DESC")
      .all()
      .map((r) => ({
        id: String(r.id),
        data: JSON.parse(String(r.draft)) as AtlasFields,
        state: String(r.state),
        revision: Number(r.revision),
      })),
    events: db
      .prepare(
        "SELECT id,source_url,json_extract(content,'$.title') title FROM president_reforms WHERE archived=0 ORDER BY date DESC",
      )
      .all()
      .map((r) => ({ id: String(r.id), title: String(r.title), source: String(r.source_url) })),
    sources: db
      .prepare(
        "SELECT label,url FROM president_sources WHERE archived=0 AND verification='verified' AND checked_at IS NOT NULL",
      )
      .all()
      .map((r) => ({ url: String(r.url), label: String(r.label) })),
    plans: db
      .prepare("SELECT id,content FROM president_quality WHERE id LIKE 'region:%'")
      .all()
      .map((r) => ({ area: String(r.id).slice(7), data: JSON.parse(String(r.content)) as AtlasFields })),
  }));
}
export function atlasAction(input: Record<string, unknown>, actor: string) {
  return accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    const id = input.id ? String(input.id) : randomUUID(),
      op = input.operation;
    const row = db.prepare("SELECT * FROM president_atlas WHERE id=?").get(id);
    if ((row?.revision ?? 0) !== input.revision || (!row && input.id))
      throw new EditorError("Versiya yangilangan.", 409);
    const previous = row ? { data: JSON.parse(String(row.draft)) as AtlasFields, state: String(row.state) } : null;
    let d = { ...defaults },
      live = row?.live ?? null,
      state = "draft";
    if (op === "save") {
      for (const key of Object.keys(defaults)) {
        const v = (input.data as AtlasFields)?.[key];
        if (typeof v !== "string" || v.length > 1200) throw new EditorError("Maydonni tekshiring.");
        d[key] = v.trim();
      }
    } else {
      if (!previous) throw new EditorError("Yozuv topilmadi.");
      d = previous.data;
      if (op === "archive") {
        state = "archived";
        live = null;
      } else {
        if (!((op === "verify" && previous.state === "draft") || (op === "publish" && previous.state === "reviewed")))
          throw new EditorError("Tekshiruv talab etiladi.", 409);
        validate(db, d);
        state = op === "verify" ? "reviewed" : "published";
        if (op === "publish") {
          for (const other of db.prepare("SELECT live FROM president_atlas WHERE live IS NOT NULL AND id<>?").all(id)) {
            const o = JSON.parse(String(other.live));
            if (["area", "year", "mode", "layer", "uz", "method_uz", "unit"].every((k) => o[k] === d[k]))
              throw new EditorError("Takroriy yozuv.", 409);
          }
          live = JSON.stringify(d);
        }
      }
    }
    const revision = Number(input.revision) + 1;
    db.prepare(
      "INSERT INTO president_atlas VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET draft=excluded.draft,live=excluded.live,state=excluded.state,revision=excluded.revision",
    ).run(id, JSON.stringify(d), live, state, revision);
    logChange(db, "atlas", id, actor, "atlas · " + op, previous, { data: d, state, revision });
    db.exec("COMMIT");
    return { id, revision, state };
  }, true);
}
const series = (...parts: string[]) => createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 20);
export function atlas(locale: Language): AtlasData {
  const water = localizedWater(locale);
  const originals = new Map(getReforms().map((r) => [r.id, r]));
  const events = water.getReforms().map((r) => {
    const place = originals.get(r.id)!.region;
    const areas = regions
      .filter(
        (a) =>
          place === a.names.uz ||
          (a.id === "qoraqalpogiston" && place.includes("Qoraqalpog‘iston") && !place.includes("va viloyatlar")),
      )
      .map((a) => a.id);
    return {
      id: r.id,
      date: r.date,
      title: r.title,
      summary: r.summary,
      kind: r.kind,
      topics: r.topics,
      areas,
      checked: r.checkedAt || "",
      source: r.source.url,
      document: r.document
        ? { number: r.document.number, title: r.document.title, url: r.document.currentUrl }
        : undefined,
    };
  });
  const base = new Map(getMetrics().map((m) => [m.metric.id, m]));
  const entries: Entry[] = water.getMetrics().map(({ metric: m, kind, source, region }) => {
    const item = base.get(m.id)!,
      u = item.metric;
    return {
      id: m.id,
      event: item.parentId || "",
      area: regions.find((a) => a.names.uz === item.region)?.id || "",
      region,
      layer: "",
      stage: kind === "target" ? "plan" : "result",
      year: m.yearFrom === m.yearTo ? String(m.yearFrom) : m.yearFrom + "–" + m.yearTo,
      mode: kind,
      value: m.value,
      unit: m.unit,
      label: m.label,
      method: m.methodology || "",
      period: m.period,
      source: source.url,
      checked: m.checkedAt || "",
      series: u.series ? series(u.series, u.label, u.unit, u.methodology || "") : m.id,
      object: "",
    };
  });
  const bindings = accessPresidentDatabase((db) =>
    db
      .prepare(
        `SELECT a.id,a.live FROM president_atlas a LEFT JOIN president_sources s ON s.url=json_extract(a.live,'$.source') AND s.archived=0 WHERE a.live IS NOT NULL AND a.state!='archived' AND ((s.verification='verified' AND s.checked_at IS NOT NULL) OR (json_extract(a.live,'$.source')='' AND json_extract(a.live,'$.citation')<>'')) ORDER BY a.id`,
      )
      .all(),
  );
  for (const b of bindings) {
    const d = JSON.parse(String(b.live)) as AtlasFields;
    const area = regions.find((a) => a.id === d.area);
    if (!area || (d.event && !events.some((e) => e.id === d.event))) continue;
    if (!d.source) {
      if (!d.issued || !URL.canParse(d.citation)) continue;
      const url = new URL(d.citation);
      if (url.protocol !== "https:" || url.username || url.password || url.port ||
          !["api.siat.stat.uz","president.uz","gov.uz","www.president.uz"].includes(url.hostname)) continue;
    }
    entries.push({
      id: String(b.id),
      event: d.event,
      area: d.area,
      region: area.names[locale],
      year: d.year,
      period: d.year,
      stage: d.stage,
      mode: d.mode,
      layer: d.layer,
      label: d[locale],
      unit: atlasUnit(d.unit, locale),
      method: d["method_" + locale],
      source: d.source || d.citation,
      checked: d.date,
      issued: d.issued,
      value: d.value === "" ? null : +d.value,
      series: series(d.layer, d.uz, d.unit, d.method_uz),
      object: d.object,
      point: d.object ? project(d.area, +d.lon, +d.lat) : undefined,
    });
  }
  return { events, entries };
}
