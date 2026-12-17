import { strategies } from "@/lib/strategies";
import { Schema } from "@/lib/seo";
import { atlasText } from "@/lib/atlas-text";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { atlas } from "@/lib/atlas";
import { areaBySlug } from "@/lib/atlas-model";
import Atlas from "./atlas";
type Props = { params: Promise<{ locale: string; slug?: string }> };
async function renderPage({ params }: Props, analytics: boolean) {
  const { locale, slug } = await params;
  const area = slug ? areaBySlug(slug) : null;
  if (
    (locale !== "uz" && locale !== "ru" && locale !== "en") ||
    (slug && !area)
  )
    notFound();
  setRequestLocale(locale);
  const t = atlasText(locale);
  const plans = area
    ? strategies()
        .filter(
          (d) =>
            d.status === "active" &&
            Number(d.period.slice(-4)) >= new Date().getFullYear() &&
            (!d.regions.length || d.regions.includes(area.id)),
        )
        .map((d) => ({
          id: d.id,
          number: d.number,
          period: d.period,
          title: d.title[locale],
          goal: d.summary[locale],
          url: d.source,
          date: d.date,
        }))
    : [];
  return (
    <>
      <Schema
        locale={locale}
        path={analytics ? "/analytics" : "/regions" + (slug ? "/" + slug : "")}
        title={area?.names[locale] ?? (analytics ? t.overview : t.title)}
      />
      <Atlas
        plans={plans}
        locale={locale}
        data={atlas(locale)}
        detail={area?.id}
        analytics={analytics}
      />
    </>
  );
}
export function Regions(props: Props) {
  return renderPage(props, false);
}
export function Analytics(props: Props) {
  return renderPage(props, true);
}
