import {published} from "@/lib/cms"
import {connection} from "next/server"
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PresidentWater } from "@/components/profile/president-water";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";
import { isSection, sections } from "@/lib/sections";

export const dynamicParams = false;

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

type SectionProps = { params: Promise<{ locale: string; section: string }> };



export async function generateMetadata({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  await connection()
  const meta=await pageMetadata(locale,section,routing.locales)
  const config=published("settings")
  const title=config["seo."+section+"."+locale]||meta.title
  const description=config["summary."+section+"."+locale]||meta.description
  return {...meta,title,description,openGraph:{...meta.openGraph,title:typeof title==="string"?title:meta.openGraph?.title,description}}
}

export default async function SectionPage({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  setRequestLocale(locale);

  return <PresidentWater section={section} />;
}
