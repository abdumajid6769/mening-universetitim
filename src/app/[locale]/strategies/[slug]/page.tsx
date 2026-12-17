import { notFound } from "next/navigation";
import { cache } from "react";
import { Link } from "@/i18n/navigation";
import { metadataFor, Schema } from "@/lib/seo";
import { strategies } from "@/lib/strategies";
import { language } from "@/lib/strategy-model";
import { words } from "@/lib/strategy-text";
import { localizedWater } from "@/lib/localized-water";
import { StrategyView } from "@/components/profile/strategy-view";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };
const lookup = cache(
  (id: string) => strategies().find((d) => d.id === id) ?? notFound(),
);
export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params,
    l = language(locale),
    d = lookup(slug);
  return metadataFor(
    l,
    "/strategies/" + slug,
    d.number + " · " + d.title[l],
    d.summary[l],
  );
}
export default async function Page({ params }: Props) {
  const { locale, slug } = await params,
    l = language(locale),
    d = lookup(slug),
    t = words(l),
    w = localizedWater(l);
  const metric = w.getMetrics().find((m) => m.metric.id === d.metric);
  return (
    <div className="page-wrap strategy-wrap">
      <Schema locale={l} path={"/strategies/" + slug} title={d.title[l]} />
      <nav>
        <Link href="/">{t("home")}</Link> /{" "}
        <Link href="/strategies">{t("name")}</Link> / {d.number}
      </nav>
      <StrategyView d={d} l={l} />
      <section className="strategy">
        <h2>{t("reforms")}</h2>
        <div className="strategy-links">
          {w
            .getReforms()
            .filter((r) => d.reforms.includes(r.id))
            .map((r) => (
              <Link key={r.id} href={"/water-reforms/" + r.id}>
                {r.title} →
              </Link>
            ))}
          {w
            .getDocuments()
            .filter((r) => d.reforms.includes(r.id))
            .map((r) => (
              <Link
                key={r.id}
                href={
                  "/documents?documents_q=" +
                  encodeURIComponent(r.document.number)
                }
              >
                {t("docs")} · {r.document.number}
              </Link>
            ))}
          {metric && (
            <Link href={"/statistics?metrics_id=" + d.metric}>
              {t("metric")} · {metric.metric.label}
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
