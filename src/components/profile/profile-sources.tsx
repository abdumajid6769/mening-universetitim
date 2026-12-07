import { getTranslations } from "next-intl/server";
import { portrait, sourceLinks } from "@/data/sources";
import type { Locale } from "@/i18n/routing";
import { ReferenceLink } from "./reference-link";

export async function ProfileSources({ locale }: { locale: Locale }) {
  const t = await getTranslations("references");

  return (
    <>
      <section className="detail-panel">
        <h2>{t("heading")}</h2>
        <ul className="reference-list">
          <li><ReferenceLink label={t("biography")} url={sourceLinks.presidency.biography[locale]} /></li>
          <li><ReferenceLink label={t("presidency")} url={sourceLinks.presidency.url} /></li>
          <li><ReferenceLink label={t("legislation")} url={sourceLinks.legislation.url} /></li>
        </ul>
      </section>
      <section id="portrait-attribution" className="detail-panel">
        <h2>{t("portraitHeading")}</h2>
        <p>{t("portraitCredit")}</p>
        <ul className="reference-list">
          <li><ReferenceLink label={t("portraitFile")} url={portrait.sourceUrl} /></li>
          <li><ReferenceLink label={t("license")} url={portrait.licenseUrl} /></li>
        </ul>
      </section>
    </>
  );
}
