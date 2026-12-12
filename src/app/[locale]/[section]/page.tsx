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
  return pageMetadata(locale, section, routing.locales);
}

export default async function SectionPage({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  setRequestLocale(locale);

  return <PresidentWater section={section} />;
}
