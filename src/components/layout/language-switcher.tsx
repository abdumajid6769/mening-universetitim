"use client";

import { Globe2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useSyncExternalStore } from "react";
import { getPathname, usePathname } from "@/i18n/navigation";
import { languageNames, routing, type Locale } from "@/i18n/routing";

type LanguageLinksProps = {
  activeLocale: Locale;
  label: string;
  pathname: string;
  query?: string;
};

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function LanguageLinks({ activeLocale, label, pathname, query }: LanguageLinksProps) {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  return (
    <div className="language-switcher" role="group" aria-label={label}>
      <Globe2 size={16} strokeWidth={1.7} className="language-icon" aria-hidden="true" />
      {routing.locales.map((locale) => (
        <a
          key={locale}
          href={getPathname({ locale, href: pathname }) + (query ? `?${query}` : "") + hash}
          onClick={(event) => {
            const dest = new URL(event.currentTarget.href);
            dest.search = window.location.search;
            dest.hash = window.location.hash;
            if (pathname === "/water-reforms") {
              const active = document.querySelector<HTMLDetailsElement>("details[data-event][open]");
              if (active?.dataset.event && (!dest.hash || dest.hash === "#xronologiya")) {
                dest.searchParams.set("event", active.dataset.event);
                dest.hash = "xronologiya";
              } else if (!dest.hash) {
                const section = Array.from(document.querySelectorAll("section[id]"))
                  .reverse()
                  .find((node) => node.getBoundingClientRect().top < 180);
                if (section) dest.hash = section.id;
              }
            }
            event.currentTarget.href = dest.href;
          }}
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
  const props = { activeLocale, label: t("language"), pathname };

  return (
    <Suspense fallback={<LanguageLinks {...props} />}>
      <LanguageLinksWithQuery {...props} />
    </Suspense>
  );
}
