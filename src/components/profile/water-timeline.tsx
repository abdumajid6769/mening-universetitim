"use client";

import { ChevronDown, ExternalLink, Link2, Search } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { kinds, metricClassifications, topics, type Catalog, type Reform, type ReformPage, type ReformSummary } from "@/types/president-water";
import { formatDate, formatNumber } from "@/lib/president-water";
import { useWaterApi } from "./use-water-api";
import { ApiStatus, eventLink } from "./water-collections";
import styles from "./president-water.module.css";

function EventDetails({ event }: { event: Reform }) {
  const metric = event.metric;
  return (
    <>
      <dl>
        <dt>Qanday masala ko‘tarilgan?</dt><dd>{event.details.issue}</dd>
        <dt>Qanday chora belgilangan?</dt><dd>{event.details.action}</dd>
        <dt>Natijasi haqida nima ma’lum?</dt><dd>{event.details.outcome}</dd>
      </dl>
      {metric && <div className={styles.detailMetric}>
        <span className={styles.badge} data-kind={event.kind}>{metric.scope}</span>
        <p><strong>{formatNumber(metric.value)} {metric.unit}</strong>
        {metric.share !== undefined && ` · sug‘oriladigan yerlarning ${formatNumber(metric.share)} foizi`}
        <br />{metric.label} · {metric.region ?? event.region} · {metric.period} · <a href={(metric.source ?? event.source).url}>{(metric.source ?? event.source).name}</a></p>
        {metric.methodology && <p className={styles.eventContext}>{metric.methodology}</p>}
        {metric.classification && <p className={styles.eventContext}>{metricClassifications[metric.classification]}</p>}
      </div>}
      <p className={styles.eventContext}>
        {event.source.name}
        {event.source.published && <> · E’lon qilingan sana <time dateTime={event.source.published}>{formatDate(event.source.published)}</time></>}
        {event.checkedAt && <> · Tekshirildi <time dateTime={event.checkedAt}>{formatDate(event.checkedAt)}</time></>}
      </p>
      {event.document && <p><a className={styles.textLink} href={event.document.currentUrl}>Huquqiy hujjat · {event.document.number}</a></p>}
      {!!event.additionalSources?.length && <ul aria-label="Qo‘shimcha rasmiy manbalar">
        {event.additionalSources.map((source) => <li key={source.url}>
          <a href={source.url}>{source.label}</a> · {source.name}
          {source.published && <> · <time dateTime={source.published}>{formatDate(source.published)}</time></>}
        </li>)}
      </ul>}
    </>
  );
}

function TimelineEvent({ event }: { event: ReformSummary }) {
  const [requested, setRequested] = useState(false);
  const detail = useWaterApi<Reform>(requested ? `/api/president-water/reforms/${encodeURIComponent(event.id)}` : null);
  const number = event.documentNumber ?? event.referenceNumber;
  return (
    <li className={styles.event}>
      <time className={styles.eventDate} dateTime={event.date}>{formatDate(event.date)}</time>
      <article className={styles.eventCard} aria-labelledby={`title-${event.id}`}>
        <div className={styles.eventMeta}>
          <span className={styles.badge} data-kind={event.kind}>{kinds[event.kind]}</span>
          {number && <span>{number}</span>}
        </div>
        <h3 id={`title-${event.id}`}>{event.title}</h3>
        <p>{event.summary}</p>
        <p className={styles.eventContext}>{event.topics.map((topic) => topics[topic]).join(" · ")} / {event.region}</p>
        <div className={styles.eventActions}>
          <a className={styles.textLink} href={event.source.url} aria-label={`Rasmiy manba: ${event.title}`}>
            Rasmiy manba <ExternalLink size={14} aria-hidden="true" />
          </a>
          <a className={styles.textLink} href={eventLink(event.id)}><Link2 size={15} aria-hidden="true" /> Voqea havolasi</a>
          <details className={styles.eventDetails} onToggle={(toggle) => { if (toggle.currentTarget.open) setRequested(true); }}>
            <summary className={styles.textLink}>Batafsil <ChevronDown size={17} aria-hidden="true" /></summary>
            {detail.state === "loading" && <p role="status">Tafsilotlar yuklanmoqda…</p>}
            {detail.state === "error" && <div role="alert">Tafsilotlarni yuklab bo‘lmadi. <button className={styles.textLink} type="button" onClick={detail.retry}>Qayta urinish</button></div>}
            {detail.state === "success" && <EventDetails event={detail.data} />}
          </details>
        </div>
      </article>
    </li>
  );
}

const emptyFilters = { query: "", year: "", topic: "", region: "", page: 1 };

function subscribeToLocation(read: () => void) {
  window.addEventListener("popstate", read);
  return () => window.removeEventListener("popstate", read);
}

function linkedEventId() { return new URLSearchParams(window.location.search).get("event") ?? ""; }

function LinkedEvent({ id }: { id: string }) {
  const result = useWaterApi<Reform>(`/api/president-water/reforms/${encodeURIComponent(id)}`);
  return <div className={styles.linkedEvent}>
    <p className={styles.kicker}>Havoladagi voqea</p>
    <ApiStatus result={result} loading="Voqea yuklanmoqda…" />
    {result.state === "success" && <>
      <h3>{result.data.title}</h3>
      <p className={styles.eventContext}>{formatDate(result.data.date)} · {result.data.region} · {kinds[result.data.kind]}</p>
      <p>{result.data.summary}</p>
      <EventDetails event={result.data} />
      <a className={styles.textLink} href={result.data.source.url}>Rasmiy manba <ExternalLink size={14} aria-hidden="true" /></a>
    </>}
  </div>;
}

export function WaterTimeline({ catalog }: { catalog: Catalog }) {
  const [filters, setFilters] = useState(emptyFilters);
  const linkedEvent = useSyncExternalStore(subscribeToLocation, linkedEventId, () => "");
  const params = new URLSearchParams({ q: filters.query, year: filters.year, topic: filters.topic, region: filters.region, page: String(filters.page) });
  const result = useWaterApi<ReformPage>(`/api/president-water/reforms?${params}`, filters.query ? 200 : 0);
  const hasFilters = Boolean(filters.query || filters.year || filters.topic || filters.region);
  const answer = result.state === "success" ? result.data : null;
  const pageCount = answer ? Math.ceil(answer.total / answer.pageSize) : 0;

  return (
    <>
      {linkedEvent && <LinkedEvent id={linkedEvent} />}
      <nav className={styles.yearNav} aria-label="Xronologiya yillari">
        <button type="button" aria-pressed={!filters.year} onClick={() => setFilters({ ...filters, year: "", page: 1 })}>Barchasi</button>
        {catalog.years.map(({ year, count }) => <button key={year} type="button" aria-pressed={filters.year === String(year)}
          aria-label={`${year}-yil, ${count} ta tekshirilgan va nashr qilingan voqea`} onClick={() => setFilters({ ...filters, year: String(year), page: 1 })}>{year}<small>{count}</small></button>)}
      </nav>
      <div className={styles.filters} role="search" aria-label="Islohotlar xronologiyasidan qidirish">
        <label className={styles.searchField}>
          Qidiruv
          <span>
            <Search size={19} aria-hidden="true" />
            <input type="search" maxLength={120} value={filters.query} placeholder="Masalan, tomchilatib sug‘orish" onChange={(event) => setFilters({ ...filters, query: event.target.value, page: 1 })} />
          </span>
        </label>
        <label>
          Hudud
          <select value={filters.region} onChange={(event) => setFilters({ ...filters, region: event.target.value, page: 1 })}>
            <option value="">Barcha hududlar</option>
            {catalog.regions.map((region) => <option key={region} value={region}>{region}</option>)}
          </select>
        </label>
        <label>
          Yo‘nalish
          <select value={filters.topic} onChange={(event) => setFilters({ ...filters, topic: event.target.value, page: 1 })}>
            <option value="">Barcha yo‘nalishlar</option>
            {Object.entries(topics).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select>
        </label>
      </div>
      <div className={styles.filterSummary}>
        <p role="status">{answer ? `${answer.total} ta voqea` : result.state === "loading" ? "Voqealar yuklanmoqda…" : ""}</p>
        <button type="button" onClick={() => setFilters(emptyFilters)} disabled={!hasFilters}>Filtrlarni tozalash</button>
      </div>
      {result.state === "error" && <div className={styles.empty} role="alert">
        Voqealarni yuklab bo‘lmadi. <button className={styles.textLink} type="button" onClick={result.retry}>Qayta urinish</button>
      </div>}
      {answer && (answer.items.length ? (
        <ol className={styles.timeline}>
          {answer.items.map((event) => <TimelineEvent key={event.id} event={event} />)}
        </ol>
      ) : (
        <div className={styles.empty}>
          <p>{filters.year && !answer.hasYear
            ? `${filters.year}-yil uchun ushbu to‘plamga tasdiqlangan suv voqeasi kiritilmagan.`
            : "Tanlangan qidiruv va filtrlarga mos voqea topilmadi."}</p>
        </div>
      ))}
      <nav className={styles.pagination} aria-label="Xronologiya sahifalari" hidden={pageCount < 2 && filters.page === 1}>
        <button type="button" className={styles.textLink} disabled={!answer || filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Oldingi</button>
        <span>{answer ? `${answer.page} / ${pageCount}` : filters.page}</span>
        <button type="button" className={styles.textLink} disabled={!answer || filters.page >= pageCount} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Keyingi</button>
      </nav>
    </>
  );
}
