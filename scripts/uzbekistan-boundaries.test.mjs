import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { polygons, renderSvg, resource, ringArea } from "./build-uzbekistan-boundaries.mjs";

const read = (name) => readFileSync(new URL(name, resource), "utf8");
const regions = JSON.parse(read("regions.json"));
const geoJson = JSON.parse(read("boundaries.geojson"));
const svg = read("boundaries.svg").replaceAll("\r\n", "\n");
const codes = ["1703", "1706", "1708", "1710", "1712", "1714", "1718", "1722", "1724", "1726", "1727", "1730", "1733", "1735"];
const rings = geoJson.features.flatMap(({ properties: { mhobt }, geometry }) =>
  polygons(geometry).flatMap((polygon) => polygon.map((ring, index) => ({ mhobt, ring, hole: index > 0 }))));

const pointKey = (point) => point.join(",");
const cross = ([ax, ay], [bx, by], [cx, cy]) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const epsilon = 1e-12;

function edgeOwners() {
  const edges = new Map();
  for (const { mhobt, ring } of rings) {
    for (let i = 1; i < ring.length; i += 1) {
      const from = pointKey(ring[i - 1]), to = pointKey(ring[i]);
      const forward = from < to;
      const edge = forward ? `${from};${to}` : `${to};${from}`;
      if (!edges.has(edge)) edges.set(edge, []);
      edges.get(edge).push({ mhobt, forward });
    }
  }
  return edges;
}

function planarCrossing(a, b, c, d) {
  const ab = [cross(a, b, c), cross(a, b, d)];
  const cd = [cross(c, d, a), cross(c, d, b)];
  return [ab, cd].every((sides) => Math.min(...sides) < -epsilon && Math.max(...sides) > epsilon);
}

function ringLocation([x, y], ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i += 1) {
    const a = ring[i - 1], b = ring[i];
    if (Math.abs(cross(a, b, [x, y])) < epsilon &&
      x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]) &&
      y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1])) return 0;
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) {
      inside = !inside;
    }
  }
  return inside ? 1 : -1;
}

test("14 ADM1 IDs, official MHOBT codes, OSM relation IDs and three names", () => {
  assert.equal(geoJson.type, "FeatureCollection");
  assert.deepEqual(regions.map(({ mhobt }) => mhobt), codes);
  assert.equal(new Set(regions.map(({ id }) => id)).size, 14);
  assert.equal(new Set(regions.map(({ osmRelationId }) => osmRelationId)).size, 14);
  assert.deepEqual(regions.map(({ id, mhobt, osmRelationId }) => [id, mhobt, osmRelationId]),
    geoJson.features.map(({ id, properties }) => [id, properties.mhobt, properties.osmRelationId]));
  assert.equal(regions.filter(({ type }) => type === "region").length, 12);
  assert.equal(regions.find(({ type }) => type === "republic")?.id, "qoraqalpogiston");
  for (const { id, names } of regions) {
    assert.match(id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.deepEqual(Object.keys(names), ["uz", "ru", "en"]);
    assert.match(names.uz, /[a-z]/);
    assert.match(names.ru, /[а-яё]/i);
    assert.match(names.en, /[a-z]/);
  }
});

test("WGS84 rings are closed, nondegenerate and consistently wound", () => {
  assert.equal(rings.length, 22);
  assert.equal(rings.filter(({ hole }) => hole).length, 2);
  for (const { mhobt, ring, hole } of rings) {
    assert.ok(ring.length >= 4, mhobt);
    assert.deepEqual(ring[0], ring.at(-1), mhobt);
    assert.equal(new Set(ring.slice(0, -1).map(pointKey)).size, ring.length - 1, mhobt);
    assert.ok(hole ? ringArea(ring) < 0 : ringArea(ring) > 0, mhobt);
    for (const point of ring) {
      assert.equal(point.length, 2);
      const [lon, lat] = point;
      assert.ok(lon >= 55 && lon <= 74 && lat >= 37 && lat <= 46, mhobt);
    }
  }
});

test("Every shared boundary is identical and retains the source neighbor pair", () => {
  const expectedPairs = [
    "1703/1714", "1703/1730", "1706/1710", "1706/1712", "1706/1733", "1706/1735",
    "1708/1712", "1708/1718", "1708/1724", "1710/1712", "1710/1718", "1710/1722",
    "1712/1718", "1712/1735", "1714/1727", "1714/1730", "1724/1727", "1726/1727", "1733/1735",
  ];
  const pairs = new Set();
  for (const owners of edgeOwners().values()) {
    assert.ok(owners.length <= 2);
    if (owners.length === 1) continue;
    const [a, b] = owners;
    assert.notEqual(a.mhobt, b.mhobt);
    assert.notEqual(a.forward, b.forward);
    pairs.add([a.mhobt, b.mhobt].sort().join("/"));
  }
  assert.deepEqual([...pairs].sort(), expectedPairs);
});

test("Exposed edges form only the five closed outlines in the source", () => {
  const neighbors = new Map();
  for (const [edge, owners] of edgeOwners()) {
    if (owners.length !== 1) continue;
    const [a, b] = edge.split(";");
    if (!neighbors.has(a)) neighbors.set(a, []);
    if (!neighbors.has(b)) neighbors.set(b, []);
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
  }
  const visited = new Set();
  let outlines = 0;
  for (const [start, adjacent] of neighbors) {
    assert.equal(adjacent.length, 2, `Open or branching boundary at ${start}`);
    if (visited.has(start)) continue;
    outlines += 1;
    const pending = [start];
    while (pending.length) {
      const point = pending.pop();
      if (visited.has(point)) continue;
      visited.add(point);
      pending.push(...neighbors.get(point));
    }
  }
  assert.equal(outlines, 5);
});

test("Polygon edges do not cross and region interiors do not overlap", () => {
  const grid = new Map();
  for (const { mhobt, ring } of rings) {
    for (let i = 1; i < ring.length; i += 1) {
      const a = ring[i - 1], b = ring[i];
      const minX = Math.floor(Math.min(a[0], b[0]) * 20), maxX = Math.floor(Math.max(a[0], b[0]) * 20);
      const minY = Math.floor(Math.min(a[1], b[1]) * 20), maxY = Math.floor(Math.max(a[1], b[1]) * 20);
      for (let x = minX; x <= maxX; x += 1) {
        for (let y = minY; y <= maxY; y += 1) {
          const key = `${x}/${y}`;
          if (!grid.has(key)) grid.set(key, []);
          const bucket = grid.get(key);
          for (const edge of bucket) {
            assert.ok(!planarCrossing(a, b, edge.a, edge.b), `Crossing: ${mhobt}/${edge.mhobt}`);
          }
          bucket.push({ a, b, mhobt });
        }
      }
    }
  }
  for (const { mhobt, ring, hole } of rings) {
    if (hole) continue;
    for (const point of ring.slice(0, -1)) {
      for (const { properties, geometry } of geoJson.features) {
        if (mhobt === properties.mhobt) continue;
        for (const [outer, ...holes] of polygons(geometry)) {
          assert.ok(ringLocation(point, outer) !== 1 || holes.some((inner) => ringLocation(point, inner) >= 0),
            `Overlapping interiors: ${mhobt}/${properties.mhobt}`);
        }
      }
    }
  }
});

test("Tashkent city is distinct and exactly fills the two holes in Tashkent Region", () => {
  const [city, region] = ["toshkent-shahri", "toshkent-viloyati"].map((id) => geoJson.features.find((feature) => feature.id === id));
  assert.equal(city.properties.mhobt, "1726");
  assert.equal(region.properties.mhobt, "1727");
  const cityRings = polygons(city.geometry).map(([ring]) => ring);
  const [regionPolygon] = polygons(region.geometry);
  const holes = regionPolygon.slice(1);
  const vertices = (list) => list.map((ring) => ring.slice(0, -1).map(pointKey).sort().join(";")).sort();
  assert.equal(cityRings.length, 2);
  assert.deepEqual(vertices(cityRings), vertices(holes));
  for (const hole of holes) {
    assert.ok(hole.every((point) => ringLocation(point, regionPolygon[0]) === 1));
  }
});

test("SVG has 14 local paths and both geometry files stay within the gzip budget", () => {
  assert.equal(svg, renderSvg(geoJson));
  assert.deepEqual([...svg.matchAll(/<path id="([^"]+)" d="([MLZ0-9. ]+)"\/>/g)].map((match) => match[1]),
    regions.map(({ id }) => id));
  assert.ok(gzipSync(svg).length <= 50 * 1024);
  assert.ok(gzipSync(read("boundaries.geojson")).length <= 50 * 1024);
  assert.match(geoJson.attribution, /OpenStreetMap contributors/);
  assert.equal(geoJson.license, "https://opendatacommons.org/licenses/odbl/1-0/");
});
