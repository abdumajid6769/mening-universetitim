"use client";
import { Regional, type Plan } from "./regional";
import {watchText} from "@/lib/monitor-text"
import { words } from "@/lib/strategy-text";
import { useSearchParams } from "next/navigation";
import { useMessages } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  selectData,
  regional,
  regions,
  slug,
  areaBySlug,
  comparable,
  layers,
  stages,
  equivalent,
  type Language,
  type AtlasData,
} from "@/lib/atlas-model";
import { atlasText } from "@/lib/atlas-text";
import dynamic from "next/dynamic";
const MapView = dynamic(() => import("./atlas-map"), {
  loading: () => (
    <div className="geo" aria-busy="true">
      <div className="viewport" />
    </div>
  ),
});
import "./atlas.css";
const distinct = (a: string[]) => Array.from(new Set(a)).sort();
export default function Atlas({
  locale,
  data,
  detail,
  analytics,
  plans,
}: {
  locale: Language;
  data: AtlasData;
  detail?: string;
  analytics: boolean;
  plans: Plan[];
}) {
  const t = atlasText(locale),
    q = new URLSearchParams(useSearchParams().toString());
  const water = useMessages().water as {
    topics: Record<string, string>;
    kinds: Record<string, string>;
  };
  const selected = areaBySlug(detail || q.get("region") || "");
  const id = selected?.id || "";
  if (id) q.set("region", id);
  const layer = layers.find((l) => l === q.get("layer")) || "count";
  const all = selectData(data, q),
    strict =
      layer !== "count" || ["mode", "metric", "stage"].some((k) => !!q.get(k));
  const scoped = (area: string) => regional(all, area, strict);
  const { events, entries } = id ? scoped(id) : all;
  const names = Object.fromEntries(regions.map((r) => [r.id, r.names[locale]]));
  function update(k: string, v: string) {
    if (k !== "page") q.delete("page");
    if (v) q.set(k, v);
    else q.delete(k);
    if (k === "layer") q.delete("metric");
    if (k === "metric" && v)
      q.set(
        "layer",
        data.entries.find((m) => m.series === v)?.layer || "count",
      );
    window.history.replaceState(null, "", location.pathname + "?" + q);
  }
  const metrics = Object.fromEntries(
    data.entries
      .filter((m) => m.value !== null)
      .map((m) => [m.series, m.label + " · " + m.unit]),
  );
  const options: Record<string, Record<string, string>> = {
    region: names,
    year: Object.fromEntries(
      distinct([
        ...data.events.map((e) => e.date.slice(0, 4)),
        ...data.entries.map((m) => m.year),
      ]).map((y) => [y, y]),
    ),
    topic: water.topics,
    kind: water.kinds,
    stage: {},
    metric: metrics,
    mode: {},
    layer: {},
  };
  for (const [key, values] of Object.entries({
    layer: layers,
    stage: stages,
    mode: ["target", "result"],
  }))
    options[key] = Object.fromEntries(values.map((v) => [v, t[v]]));
  const comparableRows = comparable(all.entries);
  function records(area: string) {
    const s = scoped(area);
    return [
      ...s.events,
      ...s.entries.filter(
        (m) => m.value === null && !s.events.some((e) => e.source === m.source),
      ),
    ];
  }
  const counts = new Map(
    regions.flatMap((r) => {
      const n = records(r.id).length;
      return n ? [[r.id, n] as const] : [];
    }),
  );
  const useCount = layer === "count" && !q.get("metric");
  const values = useCount
    ? counts
    : new Map(comparableRows.map((m) => [m.area, m.value!]));
  const unit = useCount ? t.records : comparableRows[0]?.unit || "";
  const comparison = regions
    .filter((r) => q.get("compare")?.split(",").includes(r.id))
    .slice(0, 3)
    .map((r) => r.id);
  const period = distinct(
    useCount
      ? regions.flatMap((r) =>
          records(r.id).map((e) => ("date" in e ? e.date.slice(0, 4) : e.year)),
        )
      : comparableRows.map((m) => m.period),
  );
  const years = distinct(events.map((e) => e.date.slice(0, 4)));
  const trend = years.map(
    (y) => events.filter((e) => e.date.startsWith(y)).length,
  );
  const stats = entries.filter((m) => m.value !== null);
  const page = Math.max(
    1,
    Math.min(
      Math.ceil(entries.length / 24),
      parseInt(q.get("page") || "1", 10) || 1,
    ),
  );
  const csv = new URLSearchParams(q);
  csv.set("format", "csv");
  csv.set("locale", locale);
  const results = stats.filter((r) => r.mode === "result");
  const pairs = stats.flatMap((m) => {
    if (m.mode !== "target" || !m.method) return [];
    const matches = results.filter(
      (r) =>
        r.area === m.area &&
        r.region === m.region &&
        equivalent({ ...m, mode: r.mode }, r),
    );
    return matches.length === 1 ? [[m, matches[0]]] : [];
  });
  const source = (url: string, checked: string) => (
    <small>
      <a href={url}>{t.source} ↗</a> · {t.checked} {checked || "—"}
    </small>
  );
  const reset = new URLSearchParams();
  if (detail) reset.set("region", detail);
  const detailQuery = new URLSearchParams(q);
  detailQuery.delete("region");
  detailQuery.delete("page");
  const table = (ids: string[]) => (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>{t.region}</th>
            <th>
              {useCount ? t.count : comparableRows[0]?.label || t.metric} ·{" "}
              {unit}
            </th>
            <th>{t.sources}</th>
          </tr>
        </thead>
        <tbody>
          {ids.map((key) => {
            const v = values.get(key);
            const sources = useCount
              ? records(key)
              : comparableRows.filter((m) => m.area === key);
            return (
              <tr key={key}>
                <td>
                  <Link href={"/regions/" + slug(key) + "?" + detailQuery}>
                    {names[key]}
                  </Link>
                </td>
                <td>
                  {v ?? t.empty}
                  {v !== undefined && (
                    <i
                      className="bar"
                      style={{
                        width:
                          (100 * v) / Math.max(...values.values(), 1) + "%",
                      }}
                    />
                  )}
                </td>
                <td>
                  {sources.map((m) => (
                    <a key={m.id} href={m.source}>
                      {"date" in m ? m.date : m.period} ↗{" "}
                    </a>
                  ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  return (
    <div className="page-wrap atlas">
      <nav>
        <Link
          aria-current={!analytics && !detail ? "page" : undefined}
          href={"/regions?" + q}
        >
          {t.map}
        </Link>
        <Link
          aria-current={analytics ? "page" : undefined}
          href={"/analytics?" + q}
        >
          {t.analytics}
        </Link>
      </nav>
      <h1>{detail ? names[id] : analytics ? t.overview : t.title}</h1>
      <Link href={"/strategies" + (id ? "?region=" + id : "")}>
        {words(locale)("name")} →
      </Link>
      {id&&<Link href={"/updates?region="+id}> · {watchText(locale).updates} →</Link>}
      <div className="filters">
        {Object.entries(options).map(([k, opts]) =>
          detail && k === "region" ? null : (
            <label key={k}>
              {t[k]}
              <select
                name={k}
                value={q.get(k) || ""}
                onChange={(e) => update(k, e.target.value)}
              >
                {k !== "layer" && <option value="">{t.all}</option>}
                {Object.entries(opts).map(([v, n]) => (
                  <option value={v} key={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ),
        )}
        <button
          onClick={() =>
            window.history.replaceState(
              null,
              "",
              location.pathname + "?" + reset,
            )
          }
        >
          {t.reset}
        </button>
      </div>
      {!analytics && !detail && (
        <div className="spread">
          <MapView
            locale={locale}
            area={id}
            choose={(key) => update("region", key)}
            values={values}
            entries={all.entries}
            unit={unit}
          />
          <aside key={id} data-area={id} aria-live="polite">
            <small>
              {useCount
                ? t.count
                : comparableRows[0]?.label ||
                  metrics[q.get("metric") || ""] ||
                  t[layer]}{" "}
              · {period.join(", ") || "—"}
            </small>
            <h2>{names[id] || t.regions}</h2>
            {!useCount && !values.size && (
              <p>{q.get("year") ? t.unequal : t.chooseYear}</p>
            )}
            {selected ? (
              <>
                {!useCount && (
                  <p>
                    {values.has(id) ? values.get(id) + " " + unit : t.empty}
                  </p>
                )}
                <Link href={"/regions/" + slug(id) + "?" + detailQuery}>
                  {t.open} →
                </Link>
                <Regional
                  compact
                  locale={locale}
                  entries={entries}
                  plans={plans}
                />
                <h3>{t.reforms}</h3>
                {!events.length && t.empty}
                {events.map((e) => (
                  <p key={e.id}>
                    <Link href={"/water-reforms/" + e.id}>{e.title}</Link>
                    {source(e.source, e.checked)}
                  </p>
                ))}
              </>
            ) : (
              regions.map((r) => (
                <Link
                  className="row"
                  key={r.id}
                  href={"/regions/" + slug(r.id) + "?" + detailQuery}
                >
                  {names[r.id]} <b>{values.get(r.id) ?? "—"}</b>
                </Link>
              ))
            )}
          </aside>
        </div>
      )}
      {analytics && (
        <section>
          <h2>{t.trend}</h2>
          {years.length > 1 && (
            <svg viewBox="0 0 700 170" aria-label={t.trend} role="img">
              {years.map((y, i) => {
                const x =
                    25 +
                    (650 * (+y - Number(years[0]))) /
                      (Number(years.at(-1)) - Number(years[0])),
                  py = 137 - (trend[i] * 110) / Math.max(...trend);
                return (
                  <g key={y}>
                    {i > 0 && +y === +years[i - 1] + 1 && (
                      <line
                        x1={
                          25 +
                          (650 * (+y - 1 - Number(years[0]))) /
                            (Number(years.at(-1)) - Number(years[0]))
                        }
                        x2={x}
                        y1={137 - (trend[i - 1] * 110) / Math.max(...trend)}
                        y2={py}
                        stroke="#086866"
                        strokeWidth={3}
                      />
                    )}
                    <circle cx={x} cy={py} r={5} fill="#086866" />
                    <text textAnchor="middle" x={x} y={py - 10}>
                      {trend[i]}
                    </text>
                    <text textAnchor="middle" x={x} y={160}>
                      {y}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
          {years.length ? (
            <details open={years.length < 2}>
              <summary>{t.table}</summary>
              <table>
                <tbody>
                  {years.map((y, i) => (
                    <tr key={y}>
                      <th>{y}</th>
                      <td>{trend[i]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : (
            t.empty
          )}
          <h2>{t.status}</h2>
          {entries.some((m) => m.layer)
            ? stages.map((stage) => {
                const n = new Set(
                  entries
                    .filter((m) => m.layer && m.stage === stage)
                    .map((m) => m.event || m.source),
                ).size;
                return n ? (
                  <p key={stage}>
                    {t[stage]} · {n}
                  </p>
                ) : null;
              })
            : t.empty}
          <h2>{t.pairs}</h2>
          {pairs.length
            ? pairs.map(([a, b]) => (
                <p key={a.id}>
                  {a.region} · {a.label} · {a.year} ·{" "}
                  <a href={a.source}>
                    {t.target} {a.value} {a.unit}
                  </a>{" "}
                  /{" "}
                  <a href={b.source}>
                    {t.result} {b.value} {b.unit}
                  </a>
                </p>
              ))
            : t.warning}
        </section>
      )}
      {!detail && (
        <section>
          <h2>{t.compare}</h2>
          <p>
            {t.compareHint} {t.note}
          </p>
          <div className="choices">
            {regions.map((r) => (
              <label key={r.id}>
                <input
                  type="checkbox"
                  checked={comparison.includes(r.id)}
                  disabled={
                    comparison.length >= 3 && !comparison.includes(r.id)
                  }
                  onChange={(e) =>
                    update(
                      "compare",
                      (e.target.checked
                        ? [...comparison, r.id]
                        : comparison.filter((i) => i !== r.id)
                      ).join(","),
                    )
                  }
                />{" "}
                {names[r.id]}
              </label>
            ))}
          </div>
          <p>
            {t.period} · {period.join(", ") || "—"}{" "}
            {useCount ? "" : comparableRows[0]?.method}
          </p>
          {comparison.length >= 2 && table(comparison)}
          {!useCount && !values.size && <p>{t.unequal}</p>}
          <details open={analytics}>
            <summary>{t.distribution}</summary>
            {table(Object.keys(names))}
          </details>
        </section>
      )}
      <section>
        <h2>{t.stats}</h2>
        {stats.length ? (
          <a className="download" href={"/api/president-water/atlas?" + csv}>
            {t.download} ↓
          </a>
        ) : (
          t.empty
        )}
        {detail ? (
          <Regional entries={entries} locale={locale} plans={plans} />
        ) : (
          <>
            {entries.length > 24 && (
              <nav>
                <button
                  disabled={page <= 1}
                  onClick={() => update("page", String(page - 1))}
                >
                  ← {t.backPage}
                </button>
                {page} / {Math.ceil(entries.length / 24)}
                <button
                  disabled={page * 24 >= entries.length}
                  onClick={() => update("page", String(page + 1))}
                >
                  {t.nextPage} →
                </button>
              </nav>
            )}
            <div className="cards">
              {entries.slice((page - 1) * 24, page * 24).map((m) => (
                <article key={m.id}>
                  <small>
                    {m.region} · {m.period} · {t[m.mode || m.stage]}
                  </small>
                  <h3>{m.label}</h3>
                  {m.value !== null && (
                    <strong>
                      {m.value} {m.unit}
                    </strong>
                  )}
                  <p>{m.method}</p>
                  {source(m.source, m.checked)}
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <section>
        <h2>{t.reforms}</h2>
        {!events.length && t.empty}
        <div className="cards">
          {events.map((e) => (
            <article key={e.id}>
              <small>
                {e.date} · {water.kinds[e.kind]}
              </small>
              <h3>
                <Link href={"/water-reforms/" + e.id}>{e.title}</Link>
              </h3>
              {e.summary}
              {e.document && (
                <p>
                  {t.docs} ·{" "}
                  <a href={e.document.url}>
                    {e.document.number} {e.document.title}
                  </a>
                </p>
              )}
              {source(e.source, e.checked)}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
