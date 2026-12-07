import { getTranslations } from "next-intl/server";
import { Brand } from "./brand";
import { SiteNav } from "./site-nav";

export async function SiteHeader() {
  const t = await getTranslations("nav");

  return (
    <header className="site-header">
      <a className="skip-link" href="#main-content">{t("skip")}</a>
      <div className="page-wrap header-inner">
        <Brand />
        <SiteNav />
      </div>
    </header>
  );
}
