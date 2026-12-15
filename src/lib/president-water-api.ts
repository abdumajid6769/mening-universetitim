
import {
  documentKinds,
  legalStatuses,
  metricClassifications,
  sourceTypes,
  topics,
  type Catalog,
  type MetricRecord,
  type MetricSeries,
  type PageResult,
  type ReformPage,
  type ReformSummary,
} from "@/types/president-water";
import { filterReforms, indexReforms, matchesText, normalize } from "./president-water";
import { getYearCounts } from "./president-water-db";
import { localizedWater, waterMessages } from "./localized-water";
type Water = ReturnType<typeof localizedWater>;

function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

function failure(locale: string | null) {
  return reply({ error: waterMessages(locale).error }, 503);
}

function filters(params: URLSearchParams) {
  const get = (key: string) => params.get(key)?.trim() ?? "";
  const query = get("q");
  const year = get("year");
  const topic = get("topic");
  const region = get("region");
  const pageText = params.get("page") ?? "1";
  const sizeText = params.get("pageSize") ?? "10";
  if (
    query.length > 120 ||
    region.length > 180 ||
    (year && !/^\d{4}$/.test(year)) ||
    (topic && !Object.hasOwn(topics, topic)) ||
    !/^[1-9]\d{0,6}$/.test(pageText) ||
    !/^[1-9]\d?$/.test(sizeText) ||
    Number(sizeText) > 50
  ) {
    return null;
  }
  return { query, year, topic, region, page: Number(pageText), pageSize: Number(sizeText), get };
}

function paged<T>(items: T[], { page, pageSize }: { page: number; pageSize: number }): PageResult<T> {
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

function listReforms({ getReforms, messages }: Water, filter: NonNullable<ReturnType<typeof filters>>) {
  const { matches, hasYear } = filterReforms(indexReforms(getReforms(), messages.topics), filter);
  const kind = filter.get("kind");
  const selected = kind ? matches.filter(({event})=>event.kind===kind) : matches;
  if (filter.get("order")==="asc") selected.reverse();
  const page = paged(selected, filter);
  const items: ReformSummary[] = page.items.map(({ event }) => ({
    id: event.id,
    date: event.date,
    title: event.title,
    summary: event.summary,
    topics: event.topics,
    kind: event.kind,
    region: event.region,
    tags: event.tags,
    source: event.source,
    referenceNumber: event.referenceNumber,
    documentNumber: event.document?.number,
  }));
  return reply({ ...page, items, hasYear } satisfies ReformPage);
}

function catalog({ getMetrics, getSources, getReforms, getDocuments }: Water): Catalog {
  const metrics = getMetrics();
  const reforms = getReforms();
  const sources = getSources();
  const regions = [...new Set([...reforms.map((item) => item.region), ...metrics.map((item) => item.region)])].sort();
  const organizations = [...new Set(sources.map((item) => item.name))].sort();
  const periods = [...new Set(metrics.map((item) => item.metric.period))].sort();
  const metricYears = [
    ...new Set(
      metrics.flatMap(({ metric }) => {
        const { yearFrom, yearTo } = metric;
        return yearFrom && yearTo
          ? Array.from({ length: yearTo - yearFrom + 1 }, (_, offset) => yearFrom + offset)
          : [];
      }),
    ),
  ].sort((a, b) => a - b);
  const documents = getDocuments();
  return {
    regionIds: Object.fromEntries([
      ...reforms.map((r) => [r.region, r.id]),
      ...metrics.map((r) => [r.region, r.metric.id]),
    ]),
    periodIds: Object.fromEntries(metrics.map((r) => [r.metric.period, r.metric.id])),
    organizationIds: Object.fromEntries(sources.map((r) => [r.name, r.url])),
    years: getYearCounts(),
    regions,
    organizations,
    periods,
    metricYears,
    documentCounts: {
      decree: documents.filter(({ document }) => document.kind === "decree").length,
      decision: documents.filter(({ document }) => document.kind === "decision").length,
      law: documents.filter(({ document }) => document.kind === "law").length,
    },
  };
}

function compareMetrics(records: MetricRecord[], scope: Water["scope"]): MetricSeries[] {
  const groups = new Map<string, MetricRecord[]>();
  for (const record of records) {
    const { metric, region, kind } = record;
    if (
      !metric.series ||
      !metric.methodology ||
      !metric.checkedAt ||
      !metric.yearFrom ||
      metric.yearFrom !== metric.yearTo ||
      scope(metric) !== "Yillik natija" ||
      kind !== "result"
    )
      continue;
    if (metric.periodStart && metric.periodStart !== `${metric.yearFrom}-01-01`) continue;
    if (metric.periodEnd && metric.periodEnd !== `${metric.yearTo}-12-31`) continue;
    const key = JSON.stringify([metric.series, metric.label, metric.unit, metric.methodology, region, metric.scope]);
    const group = groups.get(key) ?? [];
    group.push(record);
    groups.set(key, group);
  }
  return [...groups].flatMap(([key, records]) => {
    const [{ metric, region }] = records;
    const points = records
      .map(({ metric }) => ({ year: metric.yearFrom!, value: metric.value }))
      .sort((a, b) => a.year - b.year);
    return points.length >= 2 && new Set(points.map(({ year }) => year)).size === points.length
      ? [{ key, label: metric.label, region, unit: metric.unit, points }]
      : [];
  });
}

export function waterResource(request: Request, resource: string): Response {
  const params = new URL(request.url).searchParams;
  const lang = params.get("locale");
  try {
    params.delete("locale");
    const water = localizedWater(lang);
    const { getProfile, getOverview, getDocuments, getSources, getMetrics, getReformsForSource } = water;
    const filter = filters(params);
    if (!filter) return reply({ error: water.messages.invalidFilter }, 400);
    const { get, query, year, region } = filter;
    switch (resource) {
      case "overview":
        return reply(getOverview());
      case "profile":
        return reply(getProfile());
      case "catalog":
        return reply(catalog(water));
      case "years":
        return reply(getYearCounts());
      case "documents": {
        const records = getDocuments();
        const cabinet=water.cabinet;
        if (!params.size) return reply(records);
        const kind = get("kind");
        const status = get("status");
        // Only public catalogue requests opt into the supplementary LexUZ edition.
        if (!cabinet.archived && (get("catalogue") === "1" || kind === "government") && !status &&
            records.some(row => row.id === cabinet.reform) &&
            !records.some(row => row.document.number === cabinet.number)) {
          records.push({
            id: cabinet.reform,
            date: cabinet.date,
            summary: water.messages.government,
            source: { name: "LexUZ", url: cabinet.url, published: null, verification: "verified" },
            document: {
              number: cabinet.number, currentUrl: cabinet.url, title: cabinet["title."+water.locale],
              status: water.messages.editionDate + " · "+cabinet.edition
            }
          });
          records.sort((a,b)=>b.date.localeCompare(a.date));
        }
        if ((kind && !["program","government"].includes(kind) && !Object.hasOwn(documentKinds, kind)) || (status && !Object.hasOwn(legalStatuses, status)))
          return reply({ error: water.messages.invalidFilter }, 400);
        return reply(
          paged(
            records.filter(
              ({ date, document }) =>
                (!year || date.startsWith(year)) &&
                (!kind || (kind === "program" ? ["PQ-250","PQ-2731","PQ-2910"].includes(document.number) : kind === "government" ? /^VMQ-/i.test(document.number) : document.kind === kind)) &&
                (!status || document.legalStatus === status) &&
                matchesText(query, `${document.title} ${document.number}`),
            ),
            filter,
          ),
        );
      }
      case "document": {
        const document = getDocuments().find((item) => item.id === get("id"));
        return document ? reply(document) : reply({ error: water.messages.notFound }, 404);
      }
      case "metric-comparison":
        return reply(compareMetrics(getMetrics(), water.scope));
      case "metrics": {
        const records = getMetrics();
        if (!params.size) return reply(records);
        const kind = get("kind");
        const period = get("period");
        const classification = get("classification");
        if (kind && kind !== "result" && kind !== "target") return reply({ error: water.messages.invalidFilter }, 400);
        if (classification && !Object.hasOwn(metricClassifications, classification))
          return reply({ error: water.messages.invalidFilter }, 400);
        const selectedYear = Number(year);
        const selected = records.filter(
          ({ kind: recordKind, region: recordRegion, metric }) =>
            (!get("id") || metric.id === get("id")) &&
              (!kind || recordKind === kind) &&
            (!region || normalize(recordRegion) === normalize(region)) &&
            (!classification ||
              (metric.classification ?? (water.scope(metric) === "Qisman davr" ? "reporting" : recordKind)) ===
                classification) &&
            (!period || metric.period === period) &&
            (!year || (selectedYear >= (metric.yearFrom ?? Infinity) && selectedYear <= (metric.yearTo ?? -Infinity))),
        );
        return reply(paged(selected, filter));
      }
      case "sources": {
        const records = getSources();
        if (!params.size) return reply(records);
        records.sort((a,b)=>a.name.localeCompare(b.name) || (a.type ?? "").localeCompare(b.type ?? ""));
        const organization = get("organization");
        const type = get("type");
        if (type && !Object.hasOwn(sourceTypes, type)) return reply({ error: water.messages.invalidFilter }, 400);
        return reply(
          paged(
            records.filter(
              (item) =>
                (!organization || item.name === organization) &&
                (!type || item.type === type) &&
                (!year || item.published?.startsWith(year)) &&
                matchesText(query, `${item.label} ${item.name}`),
            ),
            filter,
          ),
        );
      }
      case "source-links": {
        const url = get("url");
        if (!getSources().some((source) => source.url === url)) return reply({ error: water.messages.notFound }, 404);
        const reforms = getReformsForSource(url);
        const ids = new Set(reforms.map(({ id }) => id));
        return reply({
          metrics: getMetrics().filter(({ source }) => source.url === url),
          reforms: reforms.map(({ id, title, date }) => ({ id, title, date })),
          documents: getDocuments().filter(({ id, document }) => ids.has(id) || document.currentUrl === url),
        });
      }
      case "reforms":
        return listReforms(water, filter);
      default:
        return reply({ error: water.messages.notFound }, 404);
    }
  } catch {
    return failure(lang);
  }
}

export function waterReform(id: string, locale: string | null = null): Response {
  if (!/^[a-z0-9-]{1,100}$/.test(id)) return reply({ error: waterMessages(locale).notFound }, 404);
  try {
    const event = localizedWater(locale).getReform(id);
    return event ? reply(event) : reply({ error: waterMessages(locale).notFound }, 404);
  } catch {
    return failure(locale);
  }
}
