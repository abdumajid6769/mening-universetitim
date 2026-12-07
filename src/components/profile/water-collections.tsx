"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useState, type ReactNode } from "react";
import { formatDate, formatNumber } from "@/lib/president-water";
import { documentKinds, legalStatuses, metricClassifications, sourceTypes, type Catalog, type DocumentRecord, type MetricRecord, type MetricSeries, type PageResult, type SourceLinks, type SourceRecord } from "@/types/president-water";
import { useWaterApi } from "./use-water-api";
import styles from "./president-water.module.css";

export function eventLink(id: string) { return `?event=${encodeURIComponent(id)}#xronologiya`; }

export function ApiStatus({ result, loading }: { result: { state: string; retry: () => void }; loading: string }) {
  if (result.state === "loading") return <p className={styles.loadPanel} role="status">{loading}</p>;
  if (result.state === "error") return <div className={styles.empty} role="alert">Ma’lumotni yuklab bo‘lmadi. <button type="button" className={styles.textLink} onClick={result.retry}>Qayta urinish</button></div>;
  return null;
}

export function Pagination({ result, onPage, label }: { result: PageResult<unknown>; onPage: (page: number) => void; label: string }) {
  const pages = Math.ceil(result.total / result.pageSize);
  if (pages < 2 && result.page === 1) return null;
  return <nav className={styles.pagination} aria-label={label}>
    <button className={styles.textLink} type="button" disabled={result.page === 1} onClick={() => onPage(result.page - 1)}>Oldingi</button>
    <span aria-live="polite">{result.page} / {Math.max(1, pages)}</span>
    <button className={styles.textLink} type="button" disabled={result.page >= pages} onClick={() => onPage(result.page + 1)}>Keyingi</button>
  </nav>;
}

type Field = { key: string; label: string; options?: [string, string][] };
const options = (items: string[]): [string, string][] => items.map((value) => [value, value]);
const yearOptions = (catalog: Catalog): [string, string][] => options(catalog.years.map(({ year }) => String(year)));

function Collection<T>({ resource, fields, label, children }: { resource: string; fields: Field[]; label: string; children: (items: T[]) => ReactNode }) {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ ...filters, page: String(page), pageSize: "8" });
  const response = useWaterApi<PageResult<T>>(`/api/president-water/${resource}?${params}`, filters.q ? 180 : 0);
  function update(key: string, value: string) { setFilters({ ...filters, [key]: value }); setPage(1); }

  return <>
    <div className={styles.catalogFilters} role="search" aria-label={`${label} filtrlari`}>
      {fields.map((field) => <label key={field.key}>{field.label}
        {field.options ? <select value={filters[field.key] ?? ""} onChange={(e) => update(field.key, e.target.value)}>
          <option value="">Barchasi</option>{field.options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
        </select> : <input type="search" maxLength={120} value={filters[field.key] ?? ""} onChange={(e) => update(field.key, e.target.value)} />}
      </label>)}
    </div>
    <ApiStatus result={response} loading={`${label} yuklanmoqda…`} />
    {response.state === "success" && <>
      <p className={styles.collectionCount} role="status">{response.data.total} ta yozuv</p>
      {response.data.items.length ? children(response.data.items) : <p className={styles.empty}>Filtrlarga mos yozuv topilmadi.</p>}
      <Pagination result={response.data} onPage={setPage} label={`${label} sahifalari`} />
    </>}
  </>;
}

export function WaterDocuments({ catalog }: { catalog: Catalog }) {
  return <>
    <dl className={styles.documentCounts}>{Object.entries(documentKinds).map(([kind, label]) => <div key={kind}><dt>{label}</dt><dd>{catalog.documentCounts[kind as keyof typeof documentKinds]}</dd></div>)}</dl>
    <Collection<DocumentRecord> resource="documents" label="Hujjatlar" fields={[
      { key: "q", label: "Hujjat nomi yoki raqami" }, { key: "year", label: "Hujjat yili", options: yearOptions(catalog) },
      { key: "kind", label: "Hujjat turi", options: Object.entries(documentKinds) }, { key: "status", label: "Huquqiy holati", options: Object.entries(legalStatuses) },
    ]}>{(records) => <ul className={styles.documents}>
      {records.map(({ id, date, summary, source, document }) => <li key={id}>
        <span className={styles.docIcon} aria-hidden="true">{document.kind === "decree" ? "PF" : document.kind === "law" ? "Q" : "PQ"}</span>
        <div><p className={styles.docMeta}><strong>{document.number}</strong> <time dateTime={date}>{formatDate(date)}</time></p>
          <h3>{document.title}</h3>
          <p className={styles.docStatus}>{legalStatuses[document.legalStatus ?? "unmarked"]}</p>
          <details className={styles.eventDetails}>
            <summary className={styles.textLink}>Hujjat tafsiloti <ChevronDown size={16} aria-hidden="true" /></summary>
            <p>{summary}</p><p>{document.status}</p>
            {document.checkedAt && <p className={styles.docStatus}>Tekshirildi · {formatDate(document.checkedAt)}</p>}
            <a className={styles.textLink} href={eventLink(id)}>Xronologiyadagi voqea</a>
          </details>
        </div>
        <div className={styles.docLinks}>
          <a href={document.currentUrl} className={styles.textLink}>Asl hujjat <ExternalLink size={14} aria-hidden="true" /></a>
          {source.url !== document.currentUrl && <a href={source.url} className={styles.textLink}>Dastlabki matn <ExternalLink size={14} aria-hidden="true" /></a>}
        </div>
      </li>)}
    </ul>}</Collection>
  </>;
}

function MetricCards({ records }: { records: MetricRecord[] }) {
  return records.length ? <div className={styles.metricGrid}>{records.map(({ source, region, metric, kind }) => <article className={styles.metricCard} data-kind={kind} key={metric.id}>
    <span className={styles.badge} data-kind={kind}>{metric.scope}</span>
    <p className={styles.metricValue}>{formatNumber(metric.value)} <span>{metric.unit}</span></p>
    <h4>{metric.label}</h4>
    {metric.share !== undefined && <p className={styles.metricShare}>Sug‘oriladigan yerlarning {formatNumber(metric.share)} foizi</p>}
    <p className={styles.metricContext}>{region} · {metric.period}</p>
    {metric.classification && <p className={styles.metricContext}>{metricClassifications[metric.classification]}</p>}
    <details className={styles.eventDetails}>
      <summary className={styles.textLink}>Hisob va manba <ChevronDown size={16} aria-hidden="true" /></summary>
      <p>{metric.methodology ?? "Manbada hisoblash usuli ko‘rsatilmagan."}</p>
      {metric.checkedAt && <p className={styles.metricContext}>Tekshirildi · {formatDate(metric.checkedAt)}</p>}
      <a href={source.url} className={styles.textLink}>{source.name} <ExternalLink size={14} aria-hidden="true" /></a>
    </details>
  </article>)}</div> : <p className={styles.metricEmpty}>Tanlangan filtrlarga mos ko‘rsatkich yo‘q.</p>;
}

function SeriesChart({ series }: { series: MetricSeries }) {
  const [selected, select] = useState(series.points[0]);
  const max = Math.max(1, ...series.points.map(({ value }) => value));
  return <figure className={styles.chart}>
    <figcaption>{series.label} · {series.region}</figcaption>
    <ul>{series.points.map((point) => <li key={point.year}><button type="button" aria-pressed={selected.year === point.year}
      aria-label={`${point.year}-yil, ${formatNumber(point.value)} ${series.unit}`} onClick={() => select(point)}>
      <span aria-hidden="true" style={{ height: `${(point.value / max) * 100}%` }} />{point.year}
    </button></li>)}</ul>
    <p role="status">{selected.year}-yil · {formatNumber(selected.value)} {series.unit}</p>
  </figure>;
}

export function WaterMetrics({ catalog }: { catalog: Catalog }) {
  const comparisons = useWaterApi<MetricSeries[]>("/api/president-water/metric-comparison");
  return <>
    <Collection<MetricRecord> resource="metrics" label="Ko‘rsatkichlar" fields={[
      { key: "kind", label: "Ko‘rsatkich turi", options: [["result", "Natija"], ["target", "Maqsad"]] },
      { key: "classification", label: "Ko‘rsatkich tasnifi", options: Object.entries(metricClassifications) },
      { key: "year", label: "Hisobot yili", options: options(catalog.metricYears.map(String)) }, { key: "region", label: "Hudud", options: options(catalog.regions) },
      { key: "period", label: "Hisobot davri", options: options(catalog.periods) },
    ]}>{(records) => <>
      <h3>E’lon qilingan natijalar</h3><MetricCards records={records.filter((item) => item.kind === "result")} />
      <h3>Belgilangan maqsadlar</h3><MetricCards records={records.filter((item) => item.kind === "target")} />
    </>}</Collection>
    {comparisons.state === "success" && comparisons.data.map((series) => <SeriesChart key={series.key} series={series} />)}
  </>;
}

function RelatedSource({ source }: { source: SourceRecord }) {
  const [opened, setOpened] = useState(false);
  const result = useWaterApi<SourceLinks>(opened ? `/api/president-water/source-links?${new URLSearchParams({ url: source.url })}` : null);
  return <li>
    <a href={source.url} className={styles.textLink}>{source.label} <ExternalLink size={14} aria-hidden="true" /></a>
    <p className={styles.eventContext}>{source.name}{source.type && ` · ${sourceTypes[source.type]}`} · {source.published ? formatDate(source.published) : "E’lon sanasi ko‘rsatilmagan"}</p>
    {source.checkedAt && <p className={styles.eventContext}>Tekshirildi · {formatDate(source.checkedAt)}</p>}
    <details className={styles.eventDetails} onToggle={(e) => { if (e.currentTarget.open) setOpened(true); }}>
      <summary className={styles.textLink}>Bog‘langan yozuvlar <ChevronDown size={16} aria-hidden="true" /></summary>
      <ApiStatus result={result} loading="Bog‘lanishlar yuklanmoqda…" />
      {result.state === "success" && (result.data.reforms.length || result.data.documents.length ? <ul className={styles.relatedList}>
        {result.data.reforms.map((item) => <li key={item.id}><a className={styles.textLink} href={eventLink(item.id)}>{item.title}</a></li>)}
        {result.data.documents.map((item) => <li key={item.id}><a className={styles.textLink} href={item.document.currentUrl}>{item.document.number} · {item.document.title}</a></li>)}
      </ul> : <p>Bu manbaga islohot yoki hujjat bog‘lanmagan.</p>)}
    </details>
  </li>;
}

export function WaterSources({ catalog }: { catalog: Catalog }) {
  return <Collection<SourceRecord> resource="sources" label="Manbalar" fields={[
    { key: "q", label: "Manba nomi" }, { key: "organization", label: "Tashkilot", options: options(catalog.organizations) },
    { key: "year", label: "E’lon yili", options: yearOptions(catalog) },
  ]}>{(items) => <ul className={styles.sourceResults}>{items.map((source) => <RelatedSource key={source.url} source={source} />)}</ul>}</Collection>;
}
