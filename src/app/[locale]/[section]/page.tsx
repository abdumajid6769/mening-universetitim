import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { PresidentWater } from "@/components/profile/president-water";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";
import { isSection, sections } from "@/lib/sections";

export const dynamicParams = false;

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

type SectionProps = { params: Promise<{ locale: string; section: string }> };

const waterSections = {
  biography: "tarjimayi-hol",
  career: "davlat-xizmati",
  timeline: "prezidentlik",
  documents: "hujjatlar",
  statistics: "korsatkichlar",
  sources: "manbalar",
} as const;

export async function generateMetadata({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  return pageMetadata(locale, section, routing.locales);
}

export default async function SectionPage({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  setRequestLocale(locale);

  if (section === "water-reforms") return <PresidentWater />;
  redirect(`/${locale}/water-reforms#${waterSections[section]}`);
}
