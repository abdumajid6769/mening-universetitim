import { Landmark, ArrowRight, ChartNoAxesColumn } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { portrait } from "@/data/sources";
import { Link } from "@/i18n/navigation";
import { PortraitImage } from "./portrait-image";

export async function ProfileHero({years,locale,config}:{years:string;locale:string;config:Record<string,string>}) {
  const t = await getTranslations("home");
  const sections = await getTranslations("sections");
  const references = await getTranslations("references");

  return (
    <section className="profile-hero" aria-labelledby="profile-title">
      <svg className="hero-contours" aria-hidden="true" viewBox="0 0 1440 600" preserveAspectRatio="none">
        {Array.from({length:12},(_,n)=><path key={n} fill="none" stroke="currentColor" d={`M-30 ${480+n*14} C440 750 600 ${180+n*25} 960 ${350+n*11} S1370 ${260+n*14} 1500 ${130+n*22}`}/>)}
      </svg>
      <div className="page-wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{t("eyebrow")} · {years}</p>
          <h1 id="profile-title">{config["headline."+locale]}</h1>
          <p className="hero-description">{config["description."+locale]}</p>
          <div className="hero-actions">
            <Link href="/water-reforms" className={buttonVariants({ variant: "light" })}>{t("browse")} <ArrowRight size={18} aria-hidden="true"/></Link>
            <Link href="/statistics" className={buttonVariants({ variant: "outline" })}>
              <ChartNoAxesColumn size={18} aria-hidden="true"/> {sections("statistics.title")}
            </Link>
          </div>
        </div>
        <figure className="portrait">
          <div className="portrait-frame">
            <Landmark className="portrait-fallback" size={102} strokeWidth={0.65} aria-hidden="true" />
            <PortraitImage alt={t("portraitAlt")} src={config.portrait?"/api/president-water/media/"+config.portrait:portrait.imageUrl} />
          </div>
          <figcaption>
            <Link href="/biography">{t("firstName")} {t("lastName")}</Link>
            <span aria-hidden="true" className="portrait-rule" />
            <Link href="/sources#portrait-attribution">{references("license")}</Link>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
