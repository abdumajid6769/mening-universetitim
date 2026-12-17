import { Link } from "@/i18n/navigation";
import type { Entry, Language } from "@/lib/atlas-model";
import { atlasText } from "@/lib/atlas-text";
import { words } from "@/lib/strategy-text";
export type Plan = {
  id: string;
  number: string;
  period: string;
  title: string;
  goal: string;
  date: string;
  url: string;
};
export function Regional({
  locale,
  entries,
  plans,
  compact = false,
}: {
  locale: Language;
  entries: Entry[];
  plans: Plan[];
  compact?: boolean;
}) {
  const t = atlasText(locale);
  const groups = new Map<string, Entry[]>();
  const projects = entries
    .filter((m) => m.value === null)
    .sort((a, b) => (b.issued || b.year).localeCompare(a.issued || a.year));
  for (const m of entries
    .filter((m) => m.value !== null)
    .sort((a, b) => a.year.localeCompare(b.year))) {
    const key = m.mode + m.series;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(m);
  }
  const cite = (m: Entry) => (
    <small>
      <a href={m.source}>
        {t.source} ↗ {m.issued || m.period}
      </a>{" "}
      · {t.checked} {m.checked}
    </small>
  );
  const timeline = (
    <div className="timeline">
      {compact && <h3>{t.brief}</h3>}
      <small>{t.asof}</small>
      {(compact ? projects.slice(0, 2) : projects).map((m) => (
        <p key={m.id}>
          <b>
            {m.issued || m.year} · {t[m.stage]}
          </b>
          <br />
          {m.label}
          {cite(m)}
        </p>
      ))}
      {!projects.length && <p>{t.empty}</p>}
    </div>
  );
  return (
    <>
      {compact && (
        <>
          {entries
            .filter((m) => m.layer === "drinking" && m.mode === "result")
            .sort((a, b) => b.year.localeCompare(a.year))
            .slice(0, 1)
            .map((m) => (
              <p className="headline" data-series="drinking" key={m.id}>
                <strong>
                  {m.year} · {m.value} {m.unit}
                </strong>
                <br />
                {m.label}
                {cite(m)}
              </p>
            ))}
          {timeline}
        </>
      )}
      {!compact && <h2>{t.annual}</h2>}
      <div className={compact ? "snapshot" : "cards annual"}>
        {[...groups.entries()]
          .sort(([, a], [, b]) => a[0].mode.localeCompare(b[0].mode))
          .map(([key, rows]) => {
            const m =
              rows.find((r) => r.year === String(new Date().getFullYear())) ||
              rows.at(-1)!;
            if (
              compact &&
              m.layer === "drinking" &&
              m.mode === "result" &&
              m.id ===
                entries
                  .filter((r) => r.layer === "drinking" && r.mode === "result")
                  .sort((a, b) => b.year.localeCompare(a.year))[0]?.id
            )
              return null;
            const max =
              m.unit === "%" ? 100 : Math.max(1, ...rows.map((r) => r.value!));
            return (
              <article key={key} data-series={m.layer}>
                <small>
                  {t[m.mode]} · {m.year}
                </small>
                <strong>
                  {m.value} {m.unit}
                </strong>
                <h3>{m.label}</h3>
                {!compact && (
                  <>
                    <p>{m.method}</p>
                    {rows.map((r) => (
                      <div className="yearline" key={r.id}>
                        <a href={r.source} title={r.issued}>
                          {r.year}
                        </a>
                        <span>
                          <i
                            style={{
                              width: (100 * r.value!) / max + "%",
                              background:
                                r.mode === "target" ? "#996124" : "var(--sea)",
                            }}
                          />
                        </span>
                        <b>
                          {r.value} {r.unit}
                        </b>
                      </div>
                    ))}
                  </>
                )}
                {cite(m)}
              </article>
            );
          })}
      </div>
      {entries.some((m) => m.layer === "drinking" || m.event === "pq-250") &&
        !entries.some(
          (m) =>
            m.layer === "irrigation" &&
            m.mode === "target" &&
            m.event === "pq-250",
        ) && (
          <p>
            {t.missingPlan} · {t.empty}
          </p>
        )}
      {!compact && (
        <>
          <h2>{t.chronology}</h2>
          {timeline}
          {plans.length > 0 && (
            <section className="regional-plans">
              <h2>{words(locale)("name")}</h2>
              <p>{t.scope}</p>
              <div className="cards">
                {plans.map((d) => (
                  <article key={d.id}>
                    <small>
                      {d.number} · {d.period}
                    </small>
                    <h3>
                      <Link href={"/strategies/" + d.id}>{d.title}</Link>
                    </h3>
                    <p>{d.goal}</p>
                    <a href={d.url}>
                      {t.docs} · {d.date} ↗
                    </a>
                  </article>
                ))}
              </div>
            </section>
          )}
          <h2>{t.sources}</h2>
          {[...new Map(entries.map((m) => [m.source, m])).values()].map((m) => (
            <p key={m.source}>
              <a href={m.source}>
                {new URL(m.source).hostname} · {m.issued || m.period} ↗
              </a>{" "}
              · {t.checked} {m.checked}
            </p>
          ))}
        </>
      )}
    </>
  );
}
