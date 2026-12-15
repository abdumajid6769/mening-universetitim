import test from "node:test";
import assert from "node:assert/strict";
import { regions, slug, areaBySlug, selectData, regional, comparable, csvCell } from "../src/lib/atlas-model.ts";
import { atlasText } from "../src/lib/atlas-text.ts";
test("14 hudud, 42 nom va lug‘at", () => {
  assert.equal(regions.length, 14);
  for (const l of ["uz", "ru", "en"]) {
    assert.equal(new Set(regions.map((r) => r.names[l])).size, 14);
    assert(Object.values(atlasText(l)).every(Boolean));
  }
  for (const r of regions) assert.equal(areaBySlug(slug(r.id)), r);
  assert.equal(slug("samarqand"), "samarkand");
});
test("Taqqoslashda davr, usul, birlik, holat va hudud tekshiriladi", () => {
  const a = {
    area: "a",
    value: 0,
    unit: "km",
    year: "y",
    period: "y",
    mode: "target",
    method: "method",
    series: "s",
    layer: "irrigation",
  };
  const b = { ...a, area: "b" };
  assert.equal(comparable([a, b]).length, 2);
  assert.deepEqual(comparable([a, a]), []);
  for (const key of ["unit", "method", "series", "period", "year", "layer", "mode"])
    assert.deepEqual(comparable([a, { ...b, [key]: "other" }]), []);
  assert.deepEqual(comparable([{ ...a, method: "" }]), []);
});
test("Filtrlar boshqa hudud yoki mavzuga tegishli yozuvni qo‘shmaydi", () => {
  const e = { id: "a", kind: "document", topics: ["saving"], areas: [], date: "2025-01-01" };
  const m = { event: "a", year: "2025", area: "b", mode: "target", stage: "plan", layer: "saving", series: "s" };
  const q = new URLSearchParams("year=2025&kind=document&topic=saving&stage=plan&mode=target&layer=saving&metric=s");
  const data = { events: [e], entries: [m] };
  assert.deepEqual(regional(selectData(data, q), "b", true), data);
  assert.equal(regional(selectData(data, q), "a", true).events.length, 0);
  for (const key of q.keys()) {
    const copy = new URLSearchParams(q);
    copy.set(key, "other");
    assert.deepEqual(selectData(data, copy), { events: [], entries: [] });
  }
});
test("CSV formula va qo‘shtirnoqlarni himoyalaydi", () => {
  assert.equal(csvCell('=a"b'), '"\'=a""b"');
  assert.equal(csvCell(0), '"0"');
});
