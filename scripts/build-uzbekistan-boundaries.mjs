import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const resource = new URL("../public/maps/uzbekistan/adm1-v1/", import.meta.url);
export const upstreamSha256 = "ce10a321778077ba38b70815b231ae63a7a289dddaeb8b858d526e1f007cd014";
export const viewBox = "0 0 960 640";
const attribution = "© OpenStreetMap contributors. Source extract by Tolegen Akynzhanov.";
const license = "https://opendatacommons.org/licenses/odbl/1-0/";
const precision = 1e7;
const tolerance = 0.002;

const key = (point) => point.join(",");
const close = (points) => [...points, points[0]];
const distanceSquared = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

export function polygons(geometry) {
  assert.ok(["Polygon", "MultiPolygon"].includes(geometry.type));
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}

export function ringArea(ring) {
  const [x, y] = ring[0];
  let twice = 0;
  for (let i = 1; i < ring.length; i += 1) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
    twice += (ax - x) * (by - y) - (bx - x) * (ay - y);
  }
  return twice / 2;
}

function segmentDistanceSquared(point, start, end) {
  const length = distanceSquared(start, end);
  if (!length) return distanceSquared(point, start);
  const t = Math.max(0, Math.min(1, ((point[0] - start[0]) * (end[0] - start[0]) +
    (point[1] - start[1]) * (end[1] - start[1])) / length));
  return distanceSquared(point, [start[0] + t * (end[0] - start[0]), start[1] + t * (end[1] - start[1])]);
}

function simplifyArc(arc) {
  if (arc.length <= 2) return arc;
  const last = arc.length - 1;
  let farthest = 0;
  let maximum = tolerance ** 2;
  for (let i = 1; i < last; i += 1) {
    const distance = segmentDistanceSquared(arc[i], arc[0], arc[last]);
    if (distance > maximum) {
      farthest = i;
      maximum = distance;
    }
  }
  if (!farthest) return [arc[0], arc[last]];
  return [...simplifyArc(arc.slice(0, farthest + 1)).slice(0, -1), ...simplifyArc(arc.slice(farthest))];
}

function simplifyRing(ring, neighbors, arcs) {
  const points = ring.slice(0, -1);
  const cuts = points.flatMap((point, i) => neighbors.get(key(point)).size === 2 ? [] : [i]);
  if (!cuts.length) {
    cuts.push(points.reduce((first, point, i) => key(point) < key(points[first]) ? i : first, 0));
  }
  if (cuts.length === 1) {
    const anchor = points[cuts[0]];
    cuts.push(points.reduce((best, point, i) => {
      const delta = distanceSquared(point, anchor) - distanceSquared(points[best], anchor);
      return delta > 0 || (delta === 0 && key(point) < key(points[best])) ? i : best;
    }, cuts[0]));
    cuts.sort((a, b) => a - b);
  }
  const result = cuts.flatMap((start, i) => {
    const end = cuts[i + 1] ?? cuts[0];
    const arc = end > start ? points.slice(start, end + 1) : [...points.slice(start), ...points.slice(0, end + 1)];
    const reversed = key(arc[0]) > key(arc.at(-1));
    const canonical = reversed ? arc.toReversed() : arc;
    const arcKey = canonical.map(key).join(";");
    if (!arcs.has(arcKey)) arcs.set(arcKey, simplifyArc(canonical));
    const simplified = arcs.get(arcKey);
    return (reversed ? simplified.toReversed() : simplified).slice(0, -1);
  });
  assert.ok(result.length >= 3, "Simplification removed a ring");
  return close(result);
}

export function buildGeoJson(source, regions) {
  const byCode = new Map(source.features.map((feature) => [String(feature.properties.code), feature]));
  assert.equal(byCode.size, regions.length);
  assert.equal(source.features.length, regions.length);
  const neighbors = new Map();
  const prepared = regions.map((region) => {
    const feature = byCode.get(region.mhobt);
    assert.equal(feature?.properties.osm_id, region.osmRelationId);
    const coordinates = polygons(feature.geometry).map((polygon) => polygon.map((ring, index) => {
      const rounded = ring.map((point) => point.map((value) => Math.round(value * precision) / precision));
      assert.deepEqual(rounded[0], rounded.at(-1));
      const oriented = (ringArea(rounded) > 0) === (index === 0) ? rounded : rounded.toReversed();
      for (let i = 1; i < oriented.length; i += 1) {
        const a = key(oriented[i - 1]), b = key(oriented[i]);
        assert.notEqual(a, b);
        if (!neighbors.has(a)) neighbors.set(a, new Set());
        if (!neighbors.has(b)) neighbors.set(b, new Set());
        neighbors.get(a).add(b);
        neighbors.get(b).add(a);
      }
      return oriented;
    }));
    return { region, coordinates };
  });
  const arcs = new Map();
  const features = prepared.map(({ region, coordinates }) => {
    const simplified = coordinates.map((polygon) => polygon.map((ring) => {
      const output = simplifyRing(ring, neighbors, arcs);
      assert.ok(ringArea(output) * ringArea(ring) > 0, `Ring orientation changed for ${region.id}`);
      return output;
    }));
    const before = coordinates.flat().reduce((area, ring) => area + ringArea(ring), 0);
    const after = simplified.flat().reduce((area, ring) => area + ringArea(ring), 0);
    assert.ok(Math.abs(after / before - 1) < 0.02, `Area changed by 2% or more for ${region.id}`);
    return {
      type: "Feature",
      id: region.id,
      properties: { mhobt: region.mhobt, osmRelationId: region.osmRelationId },
      geometry: simplified.length === 1
        ? { type: "Polygon", coordinates: simplified[0] }
        : { type: "MultiPolygon", coordinates: simplified },
    };
  });
  return { type: "FeatureCollection", attribution, license, features };
}

export function renderSvg(geoJson) {
  const latitudeScale = Math.cos(41.5 * Math.PI / 180);
  const points = geoJson.features.flatMap(({ geometry }) => polygons(geometry).flat(2));
  const xs = points.map(([lon]) => lon * latitudeScale);
  const ys = points.map(([, lat]) => -lat);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  const scale = Math.min(928 / width, 608 / height);
  const xOffset = (960 - width * scale) / 2, yOffset = (640 - height * scale) / 2;
  const project = ([lon, lat]) =>
    [xOffset + (lon * latitudeScale - left) * scale, yOffset + (-lat - top) * scale]
      .map((value) => Number(value.toFixed(5))).join(" ");
  const paths = geoJson.features.map(({ id, geometry }) => {
    const path = polygons(geometry).flatMap((polygon) => polygon.map((ring) =>
      `M${ring.slice(0, -1).map(project).join("L")}Z`)).join("");
    return `  <path id="${id}" d="${path}"/>`;
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill-rule="evenodd">`,
    "  <title>O‘zbekistonning ma’muriy hududlari</title>",
    `  <desc>${attribution} ODbL 1.0: ${license} See SOURCE.md.</desc>`,
    ...paths,
    '  <a href="https://www.openstreetmap.org/copyright"><text x="16" y="628" font-family="sans-serif" font-size="12">© OpenStreetMap contributors</text></a>',
    "</svg>",
    "",
  ].join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 3, "Usage: node scripts/build-uzbekistan-boundaries.mjs <upstream.geojson>");
  const raw = readFileSync(process.argv[2]);
  assert.equal(createHash("sha256").update(raw).digest("hex"), upstreamSha256, "Unexpected upstream file");
  const regions = JSON.parse(readFileSync(new URL("regions.json", resource), "utf8"));
  const geoJson = buildGeoJson(JSON.parse(raw), regions);
  writeFileSync(new URL("boundaries.geojson", resource), JSON.stringify(geoJson) + "\n");
  writeFileSync(new URL("boundaries.svg", resource), renderSvg(geoJson));
}
