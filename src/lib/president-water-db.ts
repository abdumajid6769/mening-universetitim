import { DatabaseSync } from "node:sqlite";
import type { Biography, Coverage, Document, DocumentRecord, Metric, MetricRecord, PresidentProfile, Reform, Source, SourceRecord, WaterOverview } from "@/types/president-water";

export function presidentDatabasePath() {
  return process.env.PRESIDENT_DB_PATH || ".data/president-water.sqlite";
}

export function accessPresidentDatabase<T>(read: (db: DatabaseSync) => T, writable = false): T {
  const db = new DatabaseSync(presidentDatabasePath(), { readOnly: !writable });
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    return read(db);
  } finally {
    db.close();
  }
}

const readDatabase = accessPresidentDatabase;

function parse<T>(value: unknown): T {
  if (typeof value !== "string") throw new Error("Missing president content record");
  return JSON.parse(value) as T;
}

type StoredBiography = Omit<Biography, "source" | "presidency"> & {
  presidency: (Omit<Biography["presidency"][number], "source"> & { sourceUrl?: string })[];
};

function readSources(db: DatabaseSync) {
  return db.prepare("SELECT * FROM president_sources WHERE archived = 0 ORDER BY published DESC, url").all().map((row): SourceRecord => ({ ...parseSource(row), label: String(row.label) }));
}

function readProfile(db: DatabaseSync, sources: SourceRecord[]): PresidentProfile {
  const row = db.prepare("SELECT * FROM president_profile WHERE id = 1").get();
  if (!row) throw new Error("President profile needs initialization");
  const biography = parse<StoredBiography>(row.biography);
  const sourceByUrl = new Map(sources.map((source) => [source.url, parseSource(source)]));
  const source = sourceByUrl.get(String(row.source_url));
  if (!source) throw new Error("Missing president biography source");
  return {
    coverage: parse<Coverage>(row.coverage),
    biography: {
      ...biography, source,
      presidency: biography.presidency.map(({ sourceUrl, ...item }) => ({ ...item, source: sourceUrl ? sourceByUrl.get(sourceUrl) : undefined })),
    },
  };
}

const reformSelect = `
  SELECT r.id, r.date, r.region, r.content, r.checked_at AS reform_checked,
         d.content AS document, d.kind AS doc_kind, d.legal_status, d.checked_at AS doc_checked,
         m.content AS metric, m.checked_at AS metric_checked, m.year_from, m.year_to, m.methodology, m.series, m.period_start, m.period_end,
         m.region AS metric_region, ms.url AS metric_url, ms.name AS metric_name, ms.published AS metric_published, ms.checked_at AS metric_source_checked, ms.type AS metric_source_type,
         s.name, s.url, s.published, s.type, s.checked_at
  FROM president_reforms r
  JOIN president_sources s ON s.url = r.source_url AND s.archived = 0
  LEFT JOIN president_documents d ON d.reform_id = r.id AND d.archived = 0
  LEFT JOIN president_metrics m ON m.reform_id = r.id AND m.archived = 0
  LEFT JOIN president_sources ms ON ms.url = m.source_url`;

function optionalText(value: unknown) {
  return typeof value === "string" && value ? value : undefined;
}

function parseSource(row: Record<string, unknown>): Source {
  return { name: String(row.name), url: String(row.url), published: row.published == null ? null : String(row.published), verification: "verified", checkedAt: optionalText(row.checked_at), type: row.type as Source["type"] };
}

function parseMetric(value: unknown, row: Record<string, unknown>): Metric {
  return {
    ...parse<Metric>(value), checkedAt: optionalText(row.metric_checked), methodology: optionalText(row.methodology),
    series: optionalText(row.series), yearFrom: typeof row.year_from === "number" ? row.year_from : undefined,
    yearTo: typeof row.year_to === "number" ? row.year_to : undefined,
    periodStart: optionalText(row.period_start), periodEnd: optionalText(row.period_end),
  };
}

function parseReform(row: Record<string, unknown>): Reform {
  return {
    ...parse<Omit<Reform, "id" | "date" | "region" | "source" | "document" | "metric">>(row.content),
    id: String(row.id), date: String(row.date), region: String(row.region),
    source: parseSource(row), checkedAt: optionalText(row.reform_checked),
    document: row.document == null ? undefined : {
      ...parse<Document>(row.document), kind: row.doc_kind as Document["kind"], legalStatus: row.legal_status as Document["legalStatus"], checkedAt: optionalText(row.doc_checked),
    },
    metric: row.metric == null ? undefined : {
      ...parseMetric(row.metric, row), region: optionalText(row.metric_region),
      source: row.metric_url ? parseSource({ url: row.metric_url, name: row.metric_name, published: row.metric_published, checked_at: row.metric_source_checked, type: row.metric_source_type }) : undefined,
    },
  };
}

function readDocuments(db: DatabaseSync): DocumentRecord[] {
  return db.prepare(`${reformSelect} WHERE r.archived = 0 AND d.reform_id IS NOT NULL ORDER BY r.date DESC, r.id`).all().map((row) => {
    const { id, date, summary, source, document } = parseReform(row);
    if (!document) throw new Error("Missing president document");
    return { id, date, summary, source, document };
  });
}

function readMetrics(db: DatabaseSync): (MetricRecord & {parentId?:string})[] {
  return db.prepare(`
    SELECT m.reform_id, m.content, m.kind, COALESCE(m.region, r.region) AS region,
           m.checked_at AS metric_checked, m.year_from, m.year_to, m.methodology, m.series, m.period_start, m.period_end,
           s.name, s.url, s.published, s.type, s.checked_at
    FROM president_metrics m
    LEFT JOIN president_reforms r ON r.id = m.reform_id
    JOIN president_sources s ON s.url = COALESCE(m.source_url, r.source_url) AND s.archived = 0
    WHERE m.archived = 0 AND (r.id IS NULL OR r.archived = 0)
    ORDER BY r.date DESC, m.id
  `).all().map((row) => ({
    parentId: optionalText(row.reform_id),
    metric: parseMetric(row.content, row),
    kind: row.kind === "target" ? "target" : "result",
    region: String(row.region),
    source: parseSource(row),
  }));
}

export function getProfile() { return readDatabase((db) => readProfile(db, readSources(db))); }
export function getDocuments() { return readDatabase(readDocuments); }
export function getMetrics() { return readDatabase(readMetrics); }
export function getSources() { return readDatabase(readSources); }

export function getOverview(): WaterOverview {
  return readDatabase((db) => {
    db.exec("BEGIN");
    const sources = readSources(db);
    const overview = { ...readProfile(db, sources), documents: readDocuments(db), metrics: readMetrics(db), sources };
    db.exec("COMMIT");
    return overview;
  });
}

export function getReforms() {
  return readDatabase((db) => db.prepare(`${reformSelect} WHERE r.archived = 0 ORDER BY r.date DESC, r.id`).all().map(parseReform));
}

export function getReform(id: string) {
  return readDatabase((db) => {
    const row = db.prepare(`${reformSelect} WHERE r.archived = 0 AND r.id = ?`).get(id);
    if (!row) return null;
    const additionalSources = db.prepare(`SELECT s.* FROM president_sources s JOIN president_reform_sources x ON x.source_url=s.url
      WHERE x.reform_id=? AND s.archived=0 ORDER BY s.published DESC, s.url`).all(id)
      .map((source) => ({ ...parseSource(source), label: String(source.label) }));
    return { ...parseReform(row), additionalSources };
  });
}

export function getReformsForSource(url: string) {
  return readDatabase((db) => db.prepare(`${reformSelect} WHERE r.archived=0 AND (s.url=? OR EXISTS
    (SELECT 1 FROM president_reform_sources x WHERE x.reform_id=r.id AND x.source_url=?)) ORDER BY r.date DESC, r.id`)
    .all(url, url).map(parseReform));
}

export function getYearCounts() {
  return readDatabase((db) => {
    const row = db.prepare("SELECT coverage FROM president_profile WHERE id = 1").get();
    const { from, to } = parse<Coverage>(row?.coverage);
    const counts = new Map(db.prepare(`SELECT substr(r.date,1,4) AS year, count(*) AS total
      FROM president_reforms r JOIN president_sources s ON s.url = r.source_url
      WHERE r.archived = 0 AND s.archived = 0 AND r.checked_at IS NOT NULL AND s.checked_at IS NOT NULL
      GROUP BY year`).all().map((item) => [Number(item.year), Number(item.total)]));
    return Array.from({ length: to - from + 1 }, (_, index) => ({ year: from + index, count: counts.get(from + index) ?? 0 }));
  });
}
