import { Link } from "@/i18n/navigation";
import { metadataFor, Schema } from "@/lib/seo";
import { strategies } from "@/lib/strategies";
import { language, findText, statuses } from "@/lib/strategy-model";
import { words } from "@/lib/strategy-text";
import { matchesText } from "@/lib/president-water";
import { regions } from "@/lib/atlas-model";
import "@/components/profile/strategies.css";
type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string>>;
};
export async function generateMetadata({ params }: Props) {
  const { locale } = await params,
    t = words(locale);
  return metadataFor(locale, "/strategies", t("name"), t("intro"));
}
export default async function Page({ params, searchParams }: Props) {
  const l = language((await params).locale),
    t = words(l),
    p = await searchParams,
    q = String(p.q || "").slice(0, 120);
  const rows = strategies().filter(
    (d) =>
      (!p.status || d.status === p.status) &&
      (!p.region || !d.regions.length || d.regions.includes(p.region)) &&
      matchesText(q, findText(d, l)),
  );
  return (
    <div className="page-wrap strategy-wrap strategy">
      <Schema locale={l} path="/strategies" title={t("name")} />
      <nav>
        <Link href="/">{t("home")}</Link> / {t("name")}
      </nav>
      <header>
        <span>
          {t("country")} · {rows.length}
        </span>
        <h1>{t("name")}</h1>
        <p>{t("intro")}</p>
      </header>
      <form role="search">
        <label>
          {t("search")}
          <input
            name="q"
            type="search"
            defaultValue={q}
            maxLength={120}
            placeholder="PF-6024"
          />
        </label>
        <label>
          {t("status")}
          <select name="status" defaultValue={p.status}>
            <option value="">{t("all")}</option>
            {statuses.map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("regions")}
          <select name="region" defaultValue={p.region}>
            <option value="">{t("all")}</option>
            {regions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.names[l]}
              </option>
            ))}
          </select>
        </label>
        <button>{t("search")}</button>
        <Link href="/strategies">{t("all")}</Link>
      </form>
      <h2>{t("timeline")}</h2>
      <div className="strategy-links">
        {rows.map((d) => (
          <a key={d.id} href={"#" + d.id}>
            {d.date.slice(0, 4)} · {d.number}
          </a>
        ))}
        <a
          href={
            "/api/strategies?locale=" +
            l +
            "&" +
            new URLSearchParams({
              q,
              status: p.status || "",
              region: p.region || "",
            })
          }
        >
          CSV ↓
        </a>
      </div>
      {!rows.length && <p role="status">{t("missing")}</p>}
      <div className="strategy-grid">
        {rows.map((d) => (
          <article key={d.id} id={d.id}>
            <span>
              {d.number} · {d.period}
            </span>
            <h3>
              <Link href={"/strategies/" + d.id}>{d.title[l]} →</Link>
            </h3>
            <p>{d.summary[l]}</p>
            <footer>
              {t(d.status)}
              {Number(d.period.slice(-4)) < new Date().getFullYear() &&
                " · " + t("ended")}{" "}
              · {t("goals")} ({d.goals.length})
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
