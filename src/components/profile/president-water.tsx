"use client";

import { ChevronDown, Droplets, ExternalLink, Landmark } from "lucide-react";
import { useEffect } from "react";
import { portrait } from "@/data/sources";
import { useWaterText } from "./use-water-text";
import { type Catalog, type PresidentProfile } from "@/types/president-water";
import { PortraitImage } from "./portrait-image";
import { useWaterApi } from "./use-water-api";
import { WaterDocuments, WaterMetrics, WaterSources } from "./water-collections";
import { WaterTimeline } from "./water-timeline";
import styles from "./president-water.module.css";

export function PresidentWater() {
  const { t } = useWaterText();
  const overview = useWaterApi<PresidentProfile>("/api/president-water/profile");
  const catalog = useWaterApi<Catalog>("/api/president-water/catalog");
  const ready = overview.state === "success" && catalog.state === "success";
  useEffect(() => {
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
  }, [ready]);

  if (overview.state === "success" && catalog.state === "success")
    return <PresidentWaterContent overview={overview.data} catalog={catalog.data} />;
  return (
    <div className={styles.page}>
      <section className={`${styles.wrap} ${styles.section}`}>
        <h1 className={styles.overviewHeading}>{t("heading")}</h1>
        {overview.state !== "error" && catalog.state !== "error" ? (
          <p role="status">{t("loading")}</p>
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

export function PresidentWaterContent({ overview, catalog }: { overview: PresidentProfile; catalog: Catalog }) {
  const { t, formatDate } = useWaterText();
  const navigation = [
    ["tarjimayi-hol", t("bio")],
    ["xronologiya", t("timeline")],
    ["hujjatlar", t("docs")],
    ["korsatkichlar", t("metrics")],
    ["manbalar", t("sources")],
  ];
  const { biography, coverage } = overview;

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="water-title">
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className={styles.kicker}>{t("heading")}</span>
            <h1 id="water-title">
              {t("first")} <span>{t("last")}</span>
            </h1>
            <p className={styles.heroSubtitle}>
              {t("policy")} · {coverage.from}–{coverage.to}
            </p>
            <p className={styles.heroIntro}>{t("intro")}</p>
            <div className={styles.heroActions}>
              <a href="#xronologiya">
                <Droplets size={18} aria-hidden="true" /> {t("explore")}
              </a>
              <a href="#tarjimayi-hol">{t("bio")}</a>
            </div>
          </div>
          <figure className={styles.heroFigure}>
            <div className={styles.portraitFrame}>
              <div className={styles.portraitPlaceholder} aria-hidden="true">
                <Landmark size={56} strokeWidth={1} />
              </div>
              <PortraitImage alt={t("portrait")} src={portrait.imageUrl} />
            </div>
            <figcaption>
              <a href={portrait.sourceUrl}>{t("press")}</a>
              <a href={portrait.licenseUrl}>CC BY-SA 4.0</a>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className={styles.jumpBar}>
        <nav className={styles.wrap} aria-label={t("sections")}>
          <ul>
            {navigation.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <section
        id="tarjimayi-hol"
        className={`${styles.wrap} ${styles.section} ${styles.bio}`}
        aria-labelledby="bio-heading"
      >
        <div>
          <span className={styles.kicker}>{t("career")}</span>
          <h2 id="bio-heading">{t("bio")}</h2>
          <p className={styles.intro}>
            <strong>{biography.fullName}.</strong> {biography.intro}
          </p>
          <a href={biography.source.url} className={styles.textLink}>
            {biography.source.name} <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
        <div className={styles.bioCard}>
          <dl className={styles.bioFacts}>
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
          </dl>
          <details className={styles.bioDetails}>
            <summary className={styles.textLink}>
              {t("details")} <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <h3 id="davlat-xizmati">{t("positions")}</h3>
            <ol className={styles.bioHistory}>
              {biography.career.map((item) => (
                <li key={item.period}>
                  <strong>{item.period}</strong>
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
            <h3 id="prezidentlik">{t("presidency")}</h3>
            <ol className={styles.bioHistory}>
              {biography.presidency.map((item) => (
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
            </ol>
          </details>
        </div>
      </section>

      <section id="xronologiya" className={styles.timelineSection} aria-labelledby="timeline-heading">
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2 id="timeline-heading">{t("events")}</h2>
            <p className={styles.intro}>{t("eventsIntro")}</p>
          </div>
          <WaterTimeline catalog={catalog} />
        </div>
      </section>

      <section id="hujjatlar" className={`${styles.wrap} ${styles.section}`} aria-labelledby="documents-heading">
        <div className={styles.sectionHead}>
          <h2 id="documents-heading">{t("laws")}</h2>
          <p className={styles.intro}>{t("lawsIntro")}</p>
        </div>
        <WaterDocuments catalog={catalog} />
      </section>

      <section id="korsatkichlar" className={styles.metricsSection} aria-labelledby="metrics-heading">
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2 id="metrics-heading">{t("figures")}</h2>
            <p className={styles.intro}>{t("figuresIntro")}</p>
          </div>
          <WaterMetrics catalog={catalog} />
        </div>
      </section>

      <section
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
        <div>
          <WaterSources catalog={catalog} />
        </div>
      </section>
    </div>
  );
}
