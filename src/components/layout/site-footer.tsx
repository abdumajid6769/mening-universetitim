import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { sectionGroups } from "@/lib/sections";
import { Brand } from "./brand";

export async function SiteFooter() {
  const t = await getTranslations();
  const groups = [
    { title: t("footer.sections"), links: ["water-reforms", "biography", "career", "timeline"] as const },
    { title: t("footer.references"), links: sectionGroups.evidence },
  ];

  return (
    <footer className="site-footer">
      <div className="page-wrap">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand />
            <p>{t("footer.description")}</p>
          </div>
          <nav className="footer-nav" aria-label={t("nav.footerLabel")}>
            {groups.map(({ title, links }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>
                  {links.map((section) => (
                    <li key={section}><Link href={`/${section}`}>{t(`sections.${section}.title`)}</Link></li>
                  ))}
                {links === sectionGroups.evidence && <li><Link href="/search">{t("nav.search")}</Link></li>}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="footer-bottom">{t("footer.disclaimer")}</div>
      </div>
    </footer>
  );
}
