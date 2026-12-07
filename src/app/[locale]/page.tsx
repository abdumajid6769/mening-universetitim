import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ProfileHero } from "@/components/profile/profile-hero";
import { SectionCard } from "@/components/profile/section-card";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";
import { sectionGroups } from "@/lib/sections";

type HomeProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: HomeProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return pageMetadata(locale);
}

export default async function HomePage({ params }: HomeProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <>
      <ProfileHero />
      <section id="profile-sections" className="page-wrap profile-sections" aria-labelledby="profile-sections-title">
        <h2 id="profile-sections-title">{t("sectionsTitle")}</h2>
        <p>{t("sectionsIntro")}</p>
        <div className="section-grid">
          {sectionGroups.explore.map((section) => <SectionCard key={section} section={section} />)}
        </div>
      </section>
    </>
  );
}
