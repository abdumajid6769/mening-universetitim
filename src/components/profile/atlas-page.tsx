import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { atlas } from "@/lib/atlas";
import { areaBySlug } from "@/lib/atlas-model";
import Atlas from "./atlas";
type Props = { params: Promise<{ locale: string; slug?: string }> };
async function renderPage({ params }: Props, analytics: boolean) {
  const { locale, slug } = await params;
  const area = slug ? areaBySlug(slug) : null;
  if ((locale !== "uz" && locale !== "ru" && locale !== "en") || (slug && !area)) notFound();
  setRequestLocale(locale);
  return <Atlas locale={locale} data={atlas(locale)} detail={area?.id} analytics={analytics} />;
}
export function Regions(props: Props) {
  return renderPage(props, false);
}
export function Analytics(props: Props) {
  return renderPage(props, true);
}
