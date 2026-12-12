"use client";

import { ExternalLink } from "lucide-react";
import { useEffect } from "react";
import { portrait } from "@/data/sources";
import { useWaterText } from "./use-water-text";
import { type Catalog, type PresidentProfile } from "@/types/president-water";
import type { Section } from "@/lib/sections";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useWaterApi } from "./use-water-api";
import { WaterDocuments, WaterMetrics, WaterSources } from "./water-collections";
import { WaterTimeline } from "./water-timeline";
import styles from "./president-water.module.css";

export function PresidentWater({ section }: { section: Section }) {
  const { t } = useWaterText();
  const overview = useWaterApi<PresidentProfile>("/api/president-water/profile");
  const catalog = useWaterApi<Catalog>("/api/president-water/catalog");
  const ready = overview.state === "success" && catalog.state === "success";
  useEffect(() => {
    const legacy = new Map(Object.entries({"tarjimayi-hol":"biography","davlat-xizmati":"career",prezidentlik:"timeline",hujjatlar:"documents",korsatkichlar:"statistics",manbalar:"sources","portrait-attribution":"sources"}));
    const destination = legacy.get(window.location.hash.slice(1));
    if (section === "water-reforms" && destination) {
      window.location.replace(window.location.href.replace("/water-reforms", "/" + destination));
      return;
    }
    if (!ready) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    const parent = target.closest("details");
    if (parent) parent.open = true;
    target.scrollIntoView();
    // Async lists above a deep link can move its destination during loading.
    const observer = new ResizeObserver(() => target.scrollIntoView());
    observer.observe(document.body);
    const stop = () => observer.disconnect();
    const timeout = setTimeout(stop, 2500);
    const controller = new AbortController();
    for (const event of ["wheel", "touchstart", "keydown", "pointerdown", "hashchange"])
      window.addEventListener(event, stop, { signal: controller.signal });
    return () => {
      stop();
      clearTimeout(timeout);
      controller.abort();
    };
  }, [ready, section]);

  if (overview.state === "success" && catalog.state === "success")
    return <PresidentWaterContent section={section} overview={overview.data} catalog={catalog.data} />;
  return (
    <div className={styles.page}>
      <section className={`${styles.wrap} ${styles.section}`}>
        <h1 className={styles.overviewHeading}>{t("heading")}</h1>
        {overview.state !== "error" && catalog.state !== "error" ? (
          <p className="skeleton" role="status">{t("loading")}</p>
        ) : (
          <div role="alert">
            {t("failed")}{" "}
            <button
              type="button"
              className={styles.textLink}
              onClick={() => {
                overview.retry();
                catalog.retry();
              }}
            >
              {t("retry")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function PresidentWaterContent({ overview, catalog, section }: { section: Section; overview: PresidentProfile; catalog: Catalog }) {
  const { t, formatDate } = useWaterText();
  const labels = useTranslations();

  const { biography, coverage } = overview;
  const title = labels(`sections.${section}.title`);
  return (
    <div className={styles.page}>
      <header className="page-wrap edition">
        <nav><Link href="/">{labels("nav.home")}</Link> / {title}</nav>
        <h1>{title}</h1>
      </header>
      {["biography","career","timeline"].includes(section) &&
      <section
        id="tarjimayi-hol"
        className={`${styles.wrap} ${styles.section} ${styles.bio}`}
        aria-labelledby="bio-heading"
      >
        <div>
          <span className={styles.kicker}>{t("career")}</span>
          <h2 id="bio-heading">{biography.fullName}</h2>
          <p className={styles.intro}>
            {biography.intro}
          </p>
          <a href={biography.source.url} className={styles.textLink}>
            {biography.source.name} <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
        <div className={styles.bioCard}>
          {section === "biography" && <dl className={styles.bioFacts}>
            <div>
              <dt>{t("birth")}</dt>
              <dd>
                <time dateTime={biography.birthDate}>{formatDate(biography.birthDate)}</time>
              </dd>
            </div>
            <div>
              <dt>{t("place")}</dt>
              <dd>{biography.birthplace}</dd>
            </div>
            <div>
              <dt>{t("education")}</dt>
              <dd>{biography.education}</dd>
            </div>
            <div>
              <dt>{t("specialty")}</dt>
              <dd>{biography.specialty}</dd>
            </div>
          </dl>}
          <div className={styles.bioDetails}>
            {section !== "timeline" && <>
            <h3 id="davlat-xizmati">{t("positions")}</h3>
            <ol className={styles.bioHistory}>
              {biography.career.map((item) => (
                <li key={item.period}>
                  <strong>{item.period}</strong>
                  <p>{item.text}</p><a href={biography.source.url} className={styles.textLink}>{t("official")}</a>
                </li>
              ))}
            </ol></>}
            {section !== "career" && <><h3 id="prezidentlik">{t("presidency")}</h3>
            <ol className={styles.bioHistory}>
              {[...biography.presidency,
                ...[["2021-10-24","4742"],["2023-07-09","6274"]]
                  .filter(([date])=>!biography.presidency.some(item=>item.date===date))
                  .map(([date,id])=>({date,text:t("election"),source:{url:"https://president.uz/oz/lists/view/"+id}}))
              ].sort((a,b)=>a.date.localeCompare(b.date)).map((item) => (
                <li key={item.date}>
                  <strong>
                    <time dateTime={item.date}>{formatDate(item.date)}</time>
                  </strong>
                  <p>{item.text}</p>
                  <a href={(item.source ?? biography.source).url} className={styles.textLink}>
                    {t("official")} <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ol></>}
          </div>
        </div>
      </section>}

      {section === "water-reforms" && <section id="xronologiya" className={styles.timelineSection} aria-labelledby="timeline-heading">
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2 className="sr-only" id="timeline-heading">{t("events")}</h2>
            <p className={styles.intro}>{t("eventsIntro")}</p>
          </div>
          <WaterTimeline catalog={catalog} />
        </div>
      </section>}

      {section === "documents" && <section id="hujjatlar" className={`${styles.wrap} ${styles.section}`} aria-labelledby="documents-heading">
        <div className={styles.sectionHead}>
          <h2 className="sr-only" id="documents-heading">{t("laws")}</h2>
          <p className={styles.intro}>{t("lawsIntro")}</p>
        </div>
        <WaterDocuments catalog={catalog} />
      </section>}

      {section === "statistics" && <section id="korsatkichlar" className={styles.metricsSection} aria-labelledby="metrics-heading">
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2 className="sr-only" id="metrics-heading">{t("figures")}</h2>
            <p className={styles.intro}>{t("figuresIntro")}</p>
          </div>
          <WaterMetrics catalog={catalog} />
        </div>
      </section>}

      {section === "sources" && <section
        id="manbalar"
        className={`${styles.wrap} ${styles.section} ${styles.sources}`}
        aria-labelledby="sources-heading"
      >
        <div>
          <h2 id="sources-heading">{t("method")}</h2>
          <p className={styles.intro}>{t("methodIntro")}</p>
          <p>
            {t("checked")} · <time dateTime={coverage.checked}>{formatDate(coverage.checked)}</time> · {t("through")} ·{" "}
            <time dateTime={coverage.through}>{formatDate(coverage.through)}</time>
          </p>
          <p>
            {t("updated")} · <time dateTime={coverage.updated}>{formatDate(coverage.updated)}</time>
          </p>
          <p id="portrait-attribution">
            {t("author")}{" "}
            <a className={styles.textLink} href={portrait.sourceUrl}>
              {t("office")}
            </a>
            . {t("crop")}{" "}
            <a className={styles.textLink} href={portrait.licenseUrl}>
              {t("license")}
            </a>
            .
          </p>
          <p className={styles.projectCredit}>{t("credit")}</p>
        </div>
        <div className={styles.sourceDirectory}>
          <WaterSources catalog={catalog} />
        </div>
      </section>}
    </div>
  );
}
