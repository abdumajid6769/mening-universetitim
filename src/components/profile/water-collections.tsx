"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useMessages } from "next-intl";
import { useWaterText } from "./use-water-text";
import {
  type Catalog,
  type DocumentRecord,
  type MetricRecord,
  type MetricSeries,
  type PageResult,
  type SourceLinks,
  type SourceRecord,
} from "@/types/president-water";
import { useWaterFilters } from "./use-water-filters";
import { useWaterApi } from "./use-water-api";
import styles from "./president-water.module.css";

export function eventLink(id: string) {
  return "/" + window.location.pathname.split("/")[1] + "/water-reforms/" + encodeURIComponent(id);
}

export function ApiStatus({ result, loading }: { result: { state: string; retry: () => void }; loading: string }) {
  const { t } = useWaterText();
  if (result.state === "loading")
    return (
      <p className={styles.loadPanel} role="status">
        {loading}
      </p>
    );
  if (result.state === "error")
    return (
      <div className={styles.empty} role="alert">
        {t("error")}{" "}
        <button type="button" className={styles.textLink} onClick={result.retry}>
          {t("retry")}
        </button>
      </div>
    );
  return null;
}

export function Pagination({
  result,
  onPage,
  label,
}: {
  result: PageResult<unknown>;
  onPage: (page: number) => void;
  label: string;
}) {
  const { t } = useWaterText();
  const pages = Math.ceil(result.total / result.pageSize);
  if (pages < 2 && result.page === 1) return null;
  return (
    <nav className={styles.pagination} aria-label={label}>
      <button
        className={styles.textLink}
        type="button"
        disabled={result.page === 1}
        onClick={() => onPage(result.page - 1)}
      >
        {t("prev")}
      </button>
      <span aria-live="polite">
        {result.page} / {Math.max(1, pages)}
      </span>
      <button
        className={styles.textLink}
        type="button"
        disabled={result.page >= pages}
        onClick={() => onPage(result.page + 1)}
      >
        {t("next")}
      </button>
    </nav>
  );
}

type Field = { key: string; label: string; options?: [string, string][] };
const options = (items: string[]): [string, string][] => items.map((value) => [value, value]);
const yearOptions = (catalog: Catalog): [string, string][] => options(catalog.years.map(({ year }) => String(year)));

function Collection<T>({
  catalog,
  resource,
  fields,
  label,
  children,
}: {
  catalog: Catalog;
  resource: string;
  fields: Field[];
  label: string;
  children: (items: T[]) => ReactNode;
}) {
  const { t } = useWaterText();
  const {
    filters,
    page,
    setPage,
    update: saveFilters,
  } = useWaterFilters(
    resource,
    resource === "metrics" ? [...fields.map((field) => field.key), "id"] : fields.map((field) => field.key),
    { region: catalog.regionIds, organization: catalog.organizationIds, period: catalog.periodIds },
  );
  const params = new URLSearchParams({ ...filters, page: String(page), pageSize: resource === "sources" ? "50" : "8" });
  if (resource === "documents") params.set("catalogue", "1");
  const response = useWaterApi<PageResult<T>>(`/api/president-water/${resource}?${params}`, filters.q ? 180 : 0);
  function update(key: string, value: string) {
    saveFilters({ ...filters, [key]: value }, 1);
  }

  return (
    <>
      <div className={styles.catalogFilters} role="search" aria-label={t("filters", { label })}>
        {fields.map((field) => (
          <label key={field.key}>
            {field.label}
            {field.options ? (
              <select value={filters[field.key] ?? ""} onChange={(e) => update(field.key, e.target.value)}>
                <option value="">{t("all")}</option>
                {field.options.map(([value, title]) => (
                  <option key={value} value={value}>
                    {title}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="search"
                maxLength={120}
                value={filters[field.key] ?? ""}
                onChange={(e) => update(field.key, e.target.value)}
              />
            )}
          </label>
        ))}
      </div>
      {filters.id && <button className={styles.textLink} onClick={() => update("id", "")}>{t("all")}</button>}
      <ApiStatus result={response} loading={t("busy", { label })} />
      {response.state === "success" && (
        <>
          <p className={styles.collectionCount} role="status">
            {t("rows", { n: response.data.total })}
          </p>
          {response.data.items.length ? children(response.data.items) : <p className={styles.empty}>{t("empty")}</p>}
          <Pagination result={response.data} onPage={setPage} label={t("pagination", { label })} />
        </>
      )}
    </>
  );
}

export function WaterDocuments({ catalog }: { catalog: Catalog }) {
  const labels = useMessages().water;
  const { t, formatDate } = useWaterText();
  return (
    <>
      <dl className={styles.documentCounts}>
        {Object.entries(labels.documentKinds).map(([kind, label]) => (
          <div key={kind}>
            <dt>{label}</dt>
            <dd>{catalog.documentCounts[kind as keyof Catalog["documentCounts"]]}</dd>
          </div>
        ))}
      </dl>
      <Link className={styles.textLink} href="/sources?sources_type=report">{t("reports")} →</Link>
      <Collection<DocumentRecord>
        catalog={catalog}
        resource="documents"
        label={t("docs")}
        fields={[
          { key: "q", label: t("docSearch") },
          { key: "year", label: t("docYear"), options: yearOptions(catalog) },
          { key: "kind", label: t("docType"), options: [...Object.entries(labels.documentKinds), ["program", t("program")], ["government", t("government")]] },
          { key: "status", label: t("status"), options: Object.entries(labels.legalStatuses) },
        ]}
      >
        {(records) => (
          <ul className={styles.documents}>
            {records.map(({ id, date, summary, source, document }) => (
              <li key={document.number}>
                <span className={styles.docIcon} aria-hidden="true">
                  {document.number.startsWith("VMQ-") ? "VMQ" : document.kind === "decree" ? "PF" : document.kind === "law" ? "Q" : "PQ"}
                </span>
                <div>
                  <p className={styles.docMeta}>
                    <strong>{document.number}</strong> <time dateTime={date}>{formatDate(date)}</time>
                  </p>
                  <h3>{document.title}</h3>
                  <p className={styles.docStatus}>{document.number.startsWith("VMQ-") ? document.status : t(`legalStatuses.${document.legalStatus ?? "unmarked"}`)}</p>
                  <details className={styles.eventDetails}>
                    <summary className={styles.textLink}>
                      {t("docDetails")} <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <p>{summary}</p>
                    <p>{document.status}</p>
                    {document.checkedAt && (
                      <p className={styles.docStatus}>
                        {t("checked")} · {formatDate(document.checkedAt)}
                      </p>
                    )}
                    <a className={styles.textLink} href={eventLink(id)}>
                      {t("event")}
                    </a>
                  </details>
                </div>
                <div className={styles.docLinks}>
                  <a href={document.currentUrl} className={styles.textLink}>
                    {t("original")} <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  {source.url !== document.currentUrl && (
                    <a href={source.url} className={styles.textLink}>
                      {t("initial")} <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Collection>
    </>
  );
}

function MetricCards({ records }: { records: MetricRecord[] }) {
  const { t, formatDate, formatNumber } = useWaterText();
  return records.length ? (
    <div className={styles.metricGrid}>
      {records.map(({ source, region, metric, kind }) => (
        <article className={styles.metricCard} data-kind={kind} key={metric.id}>
          <span className={styles.badge} data-kind={kind}>
            {t(kind)} · {metric.scope}
          </span>
          <p className={styles.metricValue}>
            {formatNumber(metric.value)} <span>{metric.unit}</span>
          </p>
          <h4>{metric.label}</h4>
          {metric.share !== undefined && (
            <p className={styles.metricShare}>{t("share", { value: formatNumber(metric.share) })}</p>
          )}
          <p className={styles.metricContext}>
            {region}<span className={styles.period}>{metric.period}</span>
          </p>
          {metric.classification && (
            <p className={styles.metricContext}>{t(`metricClassifications.${metric.classification}`)}</p>
          )}
          <details className={styles.eventDetails}>
            <summary className={styles.textLink}>
              {t("calculation")} <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <p>{metric.methodology ?? t("noMethod")}</p>
            {metric.checkedAt && (
              <p className={styles.metricContext}>
                {t("checked")} · {formatDate(metric.checkedAt)}
              </p>
            )}
            <a href={source.url} className={styles.textLink}>
              {source.name} <ExternalLink size={14} aria-hidden="true" />
            </a>
          </details>
        </article>
      ))}
    </div>
  ) : (
    <p className={styles.metricEmpty}>{t("noMetrics")}</p>
  );
}

function SeriesChart({ series }: { series: MetricSeries }) {
  const { formatNumber } = useWaterText();
  const [selected, select] = useState(series.points[0]);
  const max = Math.max(1, ...series.points.map(({ value }) => value));
  return (
    <figure className={styles.chart}>
      <figcaption>
        {series.label} · {series.region}
      </figcaption>
      <ul>
        {series.points.map((point) => (
          <li key={point.year}>
            <button
              type="button"
              aria-pressed={selected.year === point.year}
              aria-label={`${point.year}, ${formatNumber(point.value)} ${series.unit}`}
              onClick={() => select(point)}
            >
              <span aria-hidden="true" style={{ height: `${(point.value / max) * 100}%` }} />
              {point.year}
            </button>
          </li>
        ))}
      </ul>
      <p role="status">
        {selected.year} · {formatNumber(selected.value)} {series.unit}
      </p>
    </figure>
  );
}

export function WaterMetrics({ catalog }: { catalog: Catalog }) {
  const labels = useMessages().water;
  const { t } = useWaterText();
  const comparisons = useWaterApi<MetricSeries[]>("/api/president-water/metric-comparison");
  return (
    <>
      <Collection<MetricRecord>
        catalog={catalog}
        resource="metrics"
        label={t("metrics")}
        fields={[
          {
            key: "kind",
            label: t("kind"),
            options: [
              ["result", t("result")],
              ["target", t("target")],
            ],
          },
          { key: "classification", label: t("classification"), options: Object.entries(labels.metricClassifications) },
          { key: "year", label: t("reportYear"), options: options(catalog.metricYears.map(String)) },
          { key: "region", label: t("region"), options: options(catalog.regions) },
          { key: "period", label: t("period"), options: options(catalog.periods) },
        ]}
      >
        {(records) => (
          <>
            <h3>{t("results")}</h3>
            <MetricCards records={records.filter((item) => item.kind === "result")} />
            <h3>{t("targets")}</h3>
            <MetricCards records={records.filter((item) => item.kind === "target")} />
          </>
        )}
      </Collection>
      <ApiStatus result={comparisons} loading={t("busy", { label: t("byYear") })} />
      {comparisons.state === "success" && !comparisons.data.length && <p>{t("noSeries")}</p>}
      {comparisons.state === "success" &&
        comparisons.data.map((series) => <SeriesChart key={series.key} series={series} />)}
    </>
  );
}

function RelatedSource({ source }: { source: SourceRecord }) {
  const { t, formatDate } = useWaterText();
  const locale = useLocale();
  const [opened, setOpened] = useState(false);
  const result = useWaterApi<SourceLinks>(
    opened ? `/api/president-water/source-links?${new URLSearchParams({ url: source.url })}` : null,
  );
  return (
    <li>
      <a href={source.url} className={styles.textLink}>
        {source.label} <ExternalLink size={14} aria-hidden="true" />
      </a>
      <p className={styles.eventContext}>
        {source.name}
        {source.type && ` · ${t(`sourceTypes.${source.type}`)}`} ·{" "}
        {source.published ? formatDate(source.published) : t("noDate")}
      </p>
      {source.checkedAt && (
        <p className={styles.eventContext}>
          {t("checked")} · {formatDate(source.checkedAt)}
        </p>
      )}
      <details
        className={styles.eventDetails}
        onToggle={(e) => {
          if (e.currentTarget.open) setOpened(true);
        }}
      >
        <summary className={styles.textLink}>
          {t("links")} <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <ApiStatus result={result} loading={t("linksLoading")} />
        {result.state === "success" &&
          (result.data.metrics.length || result.data.reforms.length || result.data.documents.length ? (
            <ul className={styles.relatedList}>
              {result.data.metrics.map(({metric}) => <li key={metric.id}><a className={styles.textLink} href={`/${locale}/statistics?metrics_id=${encodeURIComponent(metric.id)}`}>{metric.label} · {metric.period}</a></li>)}
              {result.data.reforms.map((item) => (
                <li key={item.id}>
                  <a className={styles.textLink} href={eventLink(item.id)}>
                    {item.title}
                  </a>
                </li>
              ))}
              {result.data.documents.map((item) => (
                <li key={item.id}>
                  <a className={styles.textLink} href={item.document.currentUrl}>
                    {item.document.number} · {item.document.title}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>{t("noLinks")}</p>
          ))}
      </details>
    </li>
  );
}

export function WaterSources({ catalog }: { catalog: Catalog }) {
  const labels = useMessages().water;
  const { t } = useWaterText();
  return (
    <Collection<SourceRecord>
      catalog={catalog}
      resource="sources"
      label={t("sources")}
      fields={[
        { key: "q", label: t("sourceName") },
        { key: "type", label: t("sourceType"), options: Object.entries(labels.sourceTypes) },
        { key: "organization", label: t("org"), options: options(catalog.organizations) },
        { key: "year", label: t("year"), options: yearOptions(catalog) },
      ]}
    >
      {(items) => (
        <ul className={styles.sourceResults}>
          {Object.entries(Object.groupBy(items, s => s.name + " · " + (s.type ? t(`sourceTypes.${s.type}`) : ""))).map(([heading, group]) => <li key={heading}><h3>{heading}</h3><ul>{group?.map(source => <RelatedSource key={source.url} source={source} />)}</ul></li>)}
        </ul>
      )}
    </Collection>
  );
}
