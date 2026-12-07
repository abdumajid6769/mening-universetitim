"use client";

import { Globe2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { getPathname, usePathname } from "@/i18n/navigation";
import { languageNames, routing, type Locale } from "@/i18n/routing";

type LanguageLinksProps = {
  activeLocale: Locale;
  label: string;
  pathname: string;
  query?: string;
};

function LanguageLinks({ activeLocale, label, pathname, query }: LanguageLinksProps) {
  return (
    <div className="language-switcher" role="group" aria-label={label}>
      <Globe2 size={16} strokeWidth={1.7} className="language-icon" aria-hidden="true" />
      {routing.locales.map((locale) => (
        <a
          key={locale}
          href={getPathname({ locale, href: pathname }) + (query ? `?${query}` : "")}
          lang={locale}
          hrefLang={locale}
          aria-label={languageNames[locale]}
          aria-current={locale === activeLocale ? "true" : undefined}
        >
          {locale.toUpperCase()}
        </a>
      ))}
    </div>
  );
}

function LanguageLinksWithQuery(props: LanguageLinksProps) {
  return <LanguageLinks {...props} query={useSearchParams().toString()} />;
}

export function LanguageSwitcher() {
  const pathname = usePathname();
  const activeLocale = useLocale();
  const t = useTranslations("nav");
  if (activeLocale === "uz" && (pathname === "/water-reforms" || pathname === "/water-reforms/editor")) return null;
  const props = { activeLocale, label: t("language"), pathname };

  return (
    <Suspense fallback={<LanguageLinks {...props} />}>
      <LanguageLinksWithQuery {...props} />
    </Suspense>
  );
}
