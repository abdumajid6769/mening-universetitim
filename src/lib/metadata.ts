import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { openGraphLocales, routing, type Locale } from "@/i18n/routing";
import type { Section } from "@/lib/sections";

export async function pageMetadata(locale: Locale, section?: Section, availableLocales: readonly Locale[] = routing.locales): Promise<Metadata> {
  const t = await getTranslations({ locale });
  const title = section ? t(`sections.${section}.title`) : t("meta.siteName");
  const description = section ? t(`sections.${section}.description`) : t("meta.description");
  const href = section ? `/${section}` : "/";
  const canonical = getPathname({ locale, href });
  const languages = Object.fromEntries(availableLocales.map((language) => [
    language,
    getPathname({ locale: language, href }),
  ]));
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  return {
    ...(siteUrl && { metadataBase: new URL(siteUrl) }),
    title,
    description,
    alternates: { canonical, ...(availableLocales.length > 1 && { languages: { ...languages, "x-default": languages.uz } }) },
    openGraph: {
      type: "website",
      siteName: t("meta.siteName"),
      title: section ? `${title} | ${t("meta.siteName")}` : title,
      description,
      ...(siteUrl && { url: canonical }),
      locale: openGraphLocales[locale],
      alternateLocale: availableLocales.filter((language) => language !== locale).map((language) => openGraphLocales[language]),
    },
  };
}
