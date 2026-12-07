import { ChevronRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { PresidentWater } from "@/components/profile/president-water";
import { ProfileCollection } from "@/components/profile/profile-collection";
import { ProfileSources } from "@/components/profile/profile-sources";
import { sectionIcons } from "@/components/section-icons";
import { Link } from "@/i18n/navigation";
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
  career: "tarjimayi-hol",
  timeline: "xronologiya",
  documents: "hujjatlar",
  statistics: "korsatkichlar",
  sources: "manbalar",
} as const;

export async function generateMetadata({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  return pageMetadata(locale, section, locale === "uz" && section === "water-reforms" ? [locale] : undefined);
}

export default async function SectionPage({ params }: SectionProps) {
  const { locale, section } = await params;
  if (!hasLocale(routing.locales, locale) || !isSection(section)) notFound();
  setRequestLocale(locale);

  if (locale === "uz") {
    if (section === "water-reforms") return <PresidentWater />;
    redirect(`/uz/water-reforms#${waterSections[section]}`);
  }

  const t = await getTranslations();
  const title = t(`sections.${section}.title`);
  const Icon = sectionIcons[section];

  return (
    <>
      <div className="section-banner">
        <div className="page-wrap">
          <nav className="breadcrumbs" aria-label={t("detail.breadcrumb")}>
            <ol>
              <li><Link href="/">{t("nav.home")}</Link></li>
              <li><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{title}</span></li>
            </ol>
          </nav>
          <div className="section-banner-icon"><Icon size={25} strokeWidth={1.5} aria-hidden="true" /></div>
          <h1>{title}</h1>
          <p>{t(`sections.${section}.description`)}</p>
        </div>
      </div>
      <div className="page-wrap detail-content">
        {section === "sources"
          ? <ProfileSources locale={locale} />
          : <ProfileCollection section={section} locale={locale} />}
      </div>
    </>
  );
}
