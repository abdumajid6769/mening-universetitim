import {
  official,
  progress,
  result,
  type Lang,
  type Strategy,
} from "@/lib/strategy-model";
import { words } from "@/lib/strategy-text";
import { regions, slug } from "@/lib/atlas-model";
import { Link } from "@/i18n/navigation";
import "./strategies.css";
export function StrategyView({ d, l }: { d: Strategy; l: Lang }) {
  const t = words(l),
    fmt = new Intl.NumberFormat(l, { maximumFractionDigits: 6 });
  const num = (v: number | null) => (v === null ? t("missing") : fmt.format(v));
  const areas = regions.filter(
    (a) => !d.regions.length || d.regions.includes(a.id),
  );
  return (
    <article className="strategy">
      <header>
        <span>
          {d.number} · {d.period} · {t(d.status)}
        </span>
        <h1>{d.title[l]}</h1>
        <p>{d.summary[l]}</p>
        <small>
          {t(d.translation[l] as "original" | "official" | "independent")}
        </small>
      </header>
      <p className="law-note">{d.amendment[l]}</p>
      <dl>
        {(["date", "revisionDate", "checked", "clause"] as const).map((k) => (
          <div key={k}>
            <dt>{t(k)}</dt>
            <dd>{k === "clause" ? d.clause[l] : d[k]}</dd>
          </div>
        ))}
      </dl>
      <h2>{t("goals")}</h2>
      <div
        className="goal-table"
        tabIndex={0}
        role="region"
        aria-label={t("goals")}
      >
        <table>
          <thead>
            <tr>
              {(
                [
                  "label",
                  "unit",
                  "base",
                  "target",
                  "year",
                  "actual",
                  "report",
                  "progress",
                ] as const
              ).map((k) => (
                <th scope="col" key={k}>
                  {t(k)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.goals.map((g, i) => {
              const a = result(g),
                p = progress(g);
              return (
                <tr key={i}>
                  <th scope="row">{g.label[l]}</th>
                  <td>{g.unit}</td>
                  <td>{num(g.base)}</td>
                  <td>{num(g.target)}</td>
                  <td>{g.year}</td>
                  <td>
                    {a === null ? (
                      t("missing")
                    ) : (
                      <a href={g.evidence}>{num(a)} ↗</a>
                    )}
                  </td>
                  <td>{a === null ? t("missing") : g.report}</td>
                  <td>{p === null ? t("missing") : num(p) + "%"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2>{t("graph")}</h2>
      <p>{t("explain")}</p>
      <div className="goal-charts">
        {d.goals.map((g, i) => {
          const values = { base: g.base, target: g.target, actual: result(g) };
          const max =
            Math.max(...Object.values(values).map((n) => n ?? 0)) || 1;
          return (
            <figure key={i}>
              <figcaption>
                {g.label[l]} · {g.unit}
              </figcaption>
              {(["base", "target", "actual"] as const).map(
                (k) =>
                  values[k] !== null && (
                    <div key={k}>
                      {t(k)} · {num(values[k])}
                      <div aria-hidden="true">
                        <i
                          className={k}
                          style={{ width: (100 * values[k]) / max + "%" }}
                        />
                      </div>
                    </div>
                  ),
              )}
            </figure>
          );
        })}
      </div>
      <h2>{t("regions")}</h2>
      <div className="strategy-links">
        {!d.regions.length && <Link href="/regions">{t("country")}</Link>}
        {areas.map((a) => (
          <Link href={"/regions/" + slug(a.id)} key={a.id}>
            {a.names[l]}
          </Link>
        ))}
      </div>
      <h2>{t("source")}</h2>
      <div className="strategy-links">
        {official(d.source, true) && (
          <a href={d.source}>Lex.uz · {d.number} ↗</a>
        )}
        {d.links
          .filter((url) => official(url))
          .map((url, i) => (
            <a key={i} href={url}>
              {new URL(url).hostname} ·{" "}
              {new URL(url).searchParams.get("ONDATE")?.split(" ")[0] ||
                new URL(url).pathname.split("/").pop()}{" "}
              ↗
            </a>
          ))}
        <Link href="/analytics">{t("analytics")}</Link>
        <a href={"/api/strategies?locale=" + l + "&id=" + d.id}>CSV ↓</a>
      </div>
    </article>
  );
}
