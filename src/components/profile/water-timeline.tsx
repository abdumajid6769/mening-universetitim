"use client";


import { ChevronDown, ExternalLink, Link2, Search } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { type Catalog, type Reform, type ReformPage, type ReformSummary } from "@/types/president-water";
import Image from "next/image";
import { useMessages } from "next-intl";
import { useWaterText } from "./use-water-text";
import { useWaterFilters } from "./use-water-filters";
import { useWaterApi } from "./use-water-api";
import { ApiStatus, eventLink } from "./water-collections";
import styles from "./president-water.module.css";

export function EventDetails({ event }: { event: Reform }) {
  const { t, formatDate, formatNumber } = useWaterText();
  const metric = event.metric;
  return (
    <>
      {event.files?.map(({id,alt,title,mime},i)=>id===event.cover||mime==="image/webp"?<Image key={id} unoptimized src={"/api/president-water/media/"+id} width={960} height={540} style={{width:"100%",height:"auto"}} alt={alt}/>:<a key={i} className={styles.textLink} href={"/api/president-water/media/"+id}>{alt||title}</a>)}
      {event.details.body&&<p>{event.details.body}</p>}
      <dl>
        <dt>{t("issue")}</dt>
        <dd>{event.details.issue}</dd>
        <dt>{t("action")}</dt>
        <dd>{event.details.action}</dd>
        {event.details.work&&<><dt>{t("completedWork")}</dt><dd>{event.details.work}</dd></>}
        {event.details.plan&&<><dt>{t("futurePlan")}</dt><dd>{event.details.plan}</dd></>}
        <dt>{t("outcome")}</dt>
        <dd>{event.details.outcome}</dd>
      </dl>
      {metric && (
        <div className={styles.detailMetric}>
          <span className={styles.badge} data-kind={event.kind}>
            {metric.scope}
          </span>
          <p>
            <strong>
              {formatNumber(metric.value)} {metric.unit}
            </strong>
            {metric.share !== undefined && ` · ${t("share", { value: formatNumber(metric.share) })}`}
            <br />
            {metric.label} · {metric.region ?? event.region} · {metric.period} ·{" "}
            <a href={(metric.source ?? event.source).url}>{(metric.source ?? event.source).name}</a>
          </p>
          {metric.methodology && <p className={styles.eventContext}>{metric.methodology}</p>}
          {metric.classification && (
            <p className={styles.eventContext}>{t(`metricClassifications.${metric.classification}`)}</p>
          )}
        </div>
      )}
      <p className={styles.eventContext}>
        {event.source.name}
        {event.source.published && (
          <>
            {" "}
            · {t("published")} <time dateTime={event.source.published}>{formatDate(event.source.published)}</time>
          </>
        )}
        {event.checkedAt && (
          <>
            {" "}
            · {t("checked")} <time dateTime={event.checkedAt}>{formatDate(event.checkedAt)}</time>
          </>
        )}
      </p>
      {event.document && (
        <p>
          <a className={styles.textLink} href={event.document.currentUrl}>
            {t("legal")} · {event.document.number}
          </a>
        </p>
      )}
      {event.supplement && <p><a className={styles.textLink} href={event.supplement.url}>{event.supplement.number} · {event.supplement.title}</a></p>}
      {!!event.additionalSources?.length && (
        <ul aria-label={t("moreSources")}>
          {event.additionalSources.map((source) => (
            <li key={source.url}>
              <a href={source.url}>{source.label}</a> · {source.name}
              {source.published && (
                <>
                  {" "}
                  · <time dateTime={source.published}>{formatDate(source.published)}</time>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TimelineEvent({ event }: { event: ReformSummary }) {
  const { t, formatDate } = useWaterText();
  const [requested, setRequested] = useState(false);
  const detail = useWaterApi<Reform>(requested ? `/api/president-water/reforms/${encodeURIComponent(event.id)}` : null);
  const number = event.documentNumber ?? event.referenceNumber;
  return (
    <li className={styles.event}>
      <time className={styles.eventDate} dateTime={event.date}>
        {formatDate(event.date)}
      </time>
      <article className={styles.eventCard} aria-labelledby={`title-${event.id}`}>
        <div className={styles.eventMeta}>
          <span className={styles.badge} data-kind={event.kind}>
            {t(`kinds.${event.kind}`)}
          </span>
          {number && <span>{number}</span>}
        </div>
        <h3 id={`title-${event.id}`}><a href={eventLink(event.id)}>{event.title}</a></h3>
        <p>{event.summary}</p>
        <p className={styles.eventContext}>
          {event.topics.map((topic) => t(`topics.${topic}`)).join(" · ")} / {event.region}
        </p>
        <div className={styles.eventActions}>
          <a className={styles.textLink} href={event.source.url} aria-label={`${t("official")}: ${event.title}`}>
            {t("official")} <ExternalLink size={14} aria-hidden="true" />
          </a>
          <a className={styles.textLink} href={eventLink(event.id)}>
            <Link2 size={15} aria-hidden="true" /> {t("eventLink")}
          </a>
          <details
            data-event={event.id}
            className={styles.eventDetails}
            onToggle={(toggle) => {
              if (toggle.currentTarget.open) setRequested(true);
            }}
          >
            <summary className={styles.textLink}>
              {t("details")} <ChevronDown size={17} aria-hidden="true" />
            </summary>
            {detail.state === "loading" && <p className={styles.loadPanel} role="status">{t("detailLoading")}</p>}
            {detail.state === "error" && (
              <div role="alert">
                {t("detailError")}{" "}
                <button className={styles.textLink} type="button" onClick={detail.retry}>
                  {t("retry")}
                </button>
              </div>
            )}
            {detail.state === "success" && <EventDetails event={detail.data} />}
          </details>
        </div>
      </article>
    </li>
  );
}

const emptyFilters = { order: "", kind: "", query: "", year: "", topic: "", region: "", page: 1 };

function subscribeToLocation(read: () => void) {
  window.addEventListener("popstate", read);
  return () => window.removeEventListener("popstate", read);
}

function linkedEventId() {
  return new URLSearchParams(window.location.search).get("event") ?? "";
}

function LinkedEvent({ id }: { id: string }) {
  const { t, formatDate } = useWaterText();
  const result = useWaterApi<Reform>(`/api/president-water/reforms/${encodeURIComponent(id)}`);
  return (
    <div className={styles.linkedEvent}>
      <p className={styles.kicker}>{t("linked")}</p>
      <ApiStatus result={result} loading={t("eventLoading")} />
      {result.state === "success" && (
        <>
          <h3>{result.data.title}</h3>
          <p className={styles.eventContext}>
            {formatDate(result.data.date)} · {result.data.region} · {t(`kinds.${result.data.kind}`)}
          </p>
          <p>{result.data.summary}</p>
          <EventDetails event={result.data} />
          <a className={styles.textLink} href={result.data.source.url}>
            {t("official")} <ExternalLink size={14} aria-hidden="true" />
          </a>
        </>
      )}
    </div>
  );
}

export function WaterTimeline({ catalog }: { catalog: Catalog }) {
  const labels = useMessages().water;
  const { t } = useWaterText();
  const state = useWaterFilters("reforms", ["order", "kind", "query", "year", "region", "topic"], { region: catalog.regionIds });
  const filters = { ...emptyFilters, ...state.filters, page: state.page };
  function setFilters({ page, ...values }: typeof emptyFilters) {
    state.update(values, page);
  }
  const linkedEvent = useSyncExternalStore(subscribeToLocation, linkedEventId, () => "");
  const params = new URLSearchParams({
    q: filters.query,
    order: filters.order,
    kind: filters.kind,
    year: filters.year,
    topic: filters.topic,
    region: filters.region,
    page: String(filters.page),
  });
  const result = useWaterApi<ReformPage>(`/api/president-water/reforms?${params}`, filters.query ? 200 : 0);
  const hasFilters = Boolean(filters.order || filters.kind || filters.query || filters.year || filters.topic || filters.region);
  const answer = result.state === "success" ? result.data : null;
  const pageCount = answer ? Math.ceil(answer.total / answer.pageSize) : 0;

  return (
    <>
      {linkedEvent && <LinkedEvent id={linkedEvent} />}
      <nav className={styles.yearNav} aria-label={t("years")}>
        <button
          type="button"
          aria-pressed={!filters.year}
          onClick={() => setFilters({ ...filters, year: "", page: 1 })}
        >
          {t("all")}
        </button>
        {catalog.years.map(({ year, count }) => (
          <button
            key={year}
            type="button"
            aria-pressed={filters.year === String(year)}
            aria-label={t("annual", { year: String(year), count })}
            onClick={() => setFilters({ ...filters, year: String(year), page: 1 })}
          >
            {year}
            <small>{count}</small>
          </button>
        ))}
      </nav>
      <div className={styles.filters} role="search" aria-label={t("searchEvents")}>
        <label className={styles.searchField}>
          {t("search")}
          <span>
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              maxLength={120}
              value={filters.query}
              placeholder={t("example")}
              onChange={(event) => setFilters({ ...filters, query: event.target.value, page: 1 })}
            />
          </span>
        </label>
        <label>
          {t("region")}
          <select
            value={filters.region}
            onChange={(event) => setFilters({ ...filters, region: event.target.value, page: 1 })}
          >
            <option value="">{t("regions")}</option>
            {catalog.regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("topic")}
          <select
            value={filters.topic}
            onChange={(event) => setFilters({ ...filters, topic: event.target.value, page: 1 })}
          >
            <option value="">{t("topicsAll")}</option>
            {Object.entries(labels.topics).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.catalogFilters}>
        <label>{t("kind")}
          <select value={filters.kind} onChange={e=>setFilters({...filters,kind:e.target.value,page:1})}>
            <option value="">{t("all")}</option>
            {Object.entries(labels.kinds).map(([key,title])=><option key={key} value={key}>{title}</option>)}
          </select>
        </label>
        <label>{t("years")}
          <select value={filters.order} onChange={e=>setFilters({...filters,order:e.target.value,page:1})}>
            <option value="">{t("newest")}</option>
            <option value="asc">{t("oldest")}</option>
          </select>
        </label>
      </div>
      <div className={styles.filterSummary}>
        <p role="status">
          {answer ? t("count", { n: answer.total }) : result.state === "loading" ? t("eventsLoading") : ""}
        </p>
        <button type="button" onClick={() => setFilters(emptyFilters)} disabled={!hasFilters}>
          {t("reset")}
        </button>
      </div>
      {result.state === "error" && (
        <div className={styles.empty} role="alert">
          {t("eventsError")}{" "}
          <button className={styles.textLink} type="button" onClick={result.retry}>
            {t("retry")}
          </button>
        </div>
      )}
      {answer &&
        (answer.items.length ? (
          <ol className={styles.timeline}>
            {answer.items.map((event) => (
              <TimelineEvent key={event.id} event={event} />
            ))}
          </ol>
        ) : (
          <div className={styles.empty}>
            <p>{filters.year && !answer.hasYear ? t("noYear", { year: filters.year }) : t("noEvents")}</p>
          </div>
        ))}
      <nav className={styles.pagination} aria-label={t("pages")} hidden={pageCount < 2 && filters.page === 1}>
        <button
          type="button"
          className={styles.textLink}
          disabled={!answer || filters.page === 1}
          onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
        >
          {t("prev")}
        </button>
        <span>{answer ? `${answer.page} / ${pageCount}` : filters.page}</span>
        <button
          type="button"
          className={styles.textLink}
          disabled={!answer || filters.page >= pageCount}
          onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
        >
          {t("next")}
        </button>
      </nav>
    </>
  );
}
