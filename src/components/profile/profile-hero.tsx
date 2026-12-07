import { Landmark, LibraryBig } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { portrait } from "@/data/sources";
import { Link } from "@/i18n/navigation";
import { PortraitImage } from "./portrait-image";

export async function ProfileHero() {
  const t = await getTranslations("home");
  const references = await getTranslations("references");

  return (
    <section className="profile-hero" aria-labelledby="profile-title">
      <div className="hero-contours" aria-hidden="true" />
      <div className="page-wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 id="profile-title">
            <span>{t("firstName")}</span>
            <strong>{t("lastName")}</strong>
          </h1>
          <p className="hero-office">{t("office")}</p>
          <p className="hero-description">{t("description")}</p>
          <div className="hero-actions">
            <a href="#profile-sections" className={buttonVariants({ variant: "light" })}>{t("browse")}</a>
            <Link href="/sources" className={buttonVariants({ variant: "outline" })}>
              <LibraryBig size={17} strokeWidth={1.75} aria-hidden="true" />
              {t("sourceAction")}
            </Link>
          </div>
        </div>
        <figure className="portrait">
          <div className="portrait-frame">
            <Landmark className="portrait-fallback" size={102} strokeWidth={0.65} aria-hidden="true" />
            <PortraitImage alt={t("portraitAlt")} src={portrait.imageUrl} />
          </div>
          <figcaption>
            <Link href="/sources#portrait-attribution">{t("portraitLabel")}</Link>
            <span aria-hidden="true" className="portrait-rule" />
            <span>{references("license")}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
