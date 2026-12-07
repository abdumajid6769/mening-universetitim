import { getTranslations } from "next-intl/server";
import { SectionCard } from "@/components/profile/section-card";
import type { Locale } from "@/i18n/routing";
import { getCollectionReference, getEntries } from "@/lib/collections";
import type { Section } from "@/lib/sections";
import { ReferenceLink } from "./reference-link";
import { StatisticChart } from "./statistic-chart";

export async function ProfileCollection({ section, locale }: { section: Exclude<Section, "sources">; locale: Locale }) {
  const t = await getTranslations();
  const reference = getCollectionReference(section, locale);
  const entries = getEntries(section, locale);

  return (
    <>
      {entries.length === 0 ? (
        <section className="detail-panel">
          <h2>{t("detail.collection")}</h2>
          <p>{t(`sections.${section}.status`)}</p>
          {reference && <ReferenceLink label={t(`references.${reference.key}`)} url={reference.url} />}
        </section>
      ) : (
        entries.map((entry) => (
          <article className="detail-panel" key={entry.id}>
            <h2>{entry.title}</h2>
            {entry.subtitle && <p>{entry.subtitle}</p>}
            {entry.description && <p>{entry.description}</p>}
            {!!entry.series?.observations.length && (
              <StatisticChart observations={entry.series.observations} label={entry.title} locale={locale} />
            )}
            <ul className="reference-list">
              {entry.citations.map(({ url }) => (
                <li key={url}><ReferenceLink label={t("sections.sources.title")} url={url} /></li>
              ))}
            </ul>
          </article>
        ))
      )}
      {section === "water-reforms" && (
        <section className="related-sections">
          <h2>{t("detail.related")}</h2>
          <div className="section-grid">
            {(["documents", "statistics"] as const).map((related) => <SectionCard key={related} section={related} />)}
          </div>
        </section>
      )}
    </>
  );
}
