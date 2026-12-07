"use client";

import { ChevronDown, Droplets, ExternalLink, Landmark } from "lucide-react";
import { useEffect } from "react";
import { portrait } from "@/data/sources";
import { formatDate } from "@/lib/president-water";
import { type Catalog, type PresidentProfile } from "@/types/president-water";
import { PortraitImage } from "./portrait-image";
import { useWaterApi } from "./use-water-api";
import { WaterDocuments, WaterMetrics, WaterSources } from "./water-collections";
import { WaterTimeline } from "./water-timeline";
import styles from "./president-water.module.css";

const navigation = [
  ["tarjimayi-hol", "Tarjimayi hol"], ["xronologiya", "Xronologiya"], ["hujjatlar", "Hujjatlar"],
  ["korsatkichlar", "Ko‘rsatkichlar"], ["manbalar", "Manbalar"],
] as const;

export function PresidentWater() {
  const overview = useWaterApi<PresidentProfile>("/api/president-water/profile");
  const catalog = useWaterApi<Catalog>("/api/president-water/catalog");
  const ready = overview.state === "success" && catalog.state === "success";
  useEffect(() => {
    if (ready) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  if (overview.state === "success" && catalog.state === "success") return <PresidentWaterContent overview={overview.data} catalog={catalog.data} />;
  return (
    <div className={styles.page}>
      <section className={`${styles.wrap} ${styles.section}`}>
        <h1 className={styles.overviewHeading}>Prezident va suv islohotlari</h1>
        {overview.state !== "error" && catalog.state !== "error" ? <p role="status">Bo‘lim ma’lumotlari yuklanmoqda…</p> : (
          <div role="alert">Bo‘lim ma’lumotlarini yuklab bo‘lmadi. <button type="button" className={styles.textLink} onClick={() => { overview.retry(); catalog.retry(); }}>Qayta urinish</button></div>
        )}
      </section>
    </div>
  );
}

export function PresidentWaterContent({ overview, catalog }: { overview: PresidentProfile; catalog: Catalog }) {
  const { biography, coverage } = overview;

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="water-title">
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className={styles.kicker}>Prezident va suv islohotlari</span>
            <h1 id="water-title">Shavkat <span>Mirziyoyev</span></h1>
            <p className={styles.heroSubtitle}>Suv siyosati va islohotlar · {coverage.from}–{coverage.to}</p>
            <p className={styles.heroIntro}>
              Shavkat Mirziyoyevning davlat xizmatidagi faoliyati va O‘zbekistonda suv siyosati qanday o‘zgargani bilan tanishing.
              Har bir qaror, tashabbus va e’lon qilingan natija birlamchi manbaga bog‘langan.
            </p>
            <div className={styles.heroActions}>
              <a href="#xronologiya"><Droplets size={18} aria-hidden="true" /> Islohotlarni ko‘rish</a>
              <a href="#tarjimayi-hol">Tarjimayi hol</a>
            </div>
          </div>
          <figure className={styles.heroFigure}>
            <div className={styles.portraitFrame}>
              <div className={styles.portraitPlaceholder} aria-hidden="true"><Landmark size={56} strokeWidth={1} /></div>
              <PortraitImage alt="Shavkat Mirziyoyevning O‘zbekiston bayrog‘i yonidagi rasmiy portreti" src={portrait.imageUrl} />
            </div>
            <figcaption><a href={portrait.sourceUrl}>Prezident Matbuot xizmati</a><a href={portrait.licenseUrl}>CC BY-SA 4.0</a></figcaption>
          </figure>
        </div>
      </section>

      <div className={styles.jumpBar}>
        <nav className={styles.wrap} aria-label="Sahifa bo‘limlari">
          <ul>{navigation.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
        </nav>
      </div>

      <section id="tarjimayi-hol" className={`${styles.wrap} ${styles.section} ${styles.bio}`} aria-labelledby="bio-heading">
        <div>
          <span className={styles.kicker}>Faoliyat va davlat xizmati</span>
          <h2 id="bio-heading">Tarjimayi hol</h2>
          <p className={styles.intro}><strong>{biography.fullName}.</strong> {biography.intro}</p>
          <a href={biography.source.url} className={styles.textLink}>{biography.source.name} <ExternalLink size={14} aria-hidden="true" /></a>
        </div>
        <div className={styles.bioCard}>
          <dl className={styles.bioFacts}>
            <div><dt>Tug‘ilgan sanasi</dt><dd><time dateTime={biography.birthDate}>{formatDate(biography.birthDate)}</time></dd></div>
            <div><dt>Tug‘ilgan joyi</dt><dd>{biography.birthplace}</dd></div>
            <div><dt>Ta’limi</dt><dd>{biography.education}</dd></div>
            <div><dt>Mutaxassisligi</dt><dd>{biography.specialty}</dd></div>
          </dl>
          <details className={styles.bioDetails}>
            <summary className={styles.textLink}>Batafsil <ChevronDown size={17} aria-hidden="true" /></summary>
            <h3>Mehnat faoliyati va davlat lavozimlari</h3>
            <ol className={styles.bioHistory}>
              {biography.career.map((item) => <li key={item.period}><strong>{item.period}</strong><p>{item.text}</p></li>)}
            </ol>
            <h3>Prezidentlik faoliyatidagi muhim sanalar</h3>
            <ol className={styles.bioHistory}>
              {biography.presidency.map((item) => (
                <li key={item.date}>
                  <strong><time dateTime={item.date}>{formatDate(item.date)}</time></strong><p>{item.text}</p>
                  <a href={(item.source ?? biography.source).url} className={styles.textLink}>Rasmiy manba <ExternalLink size={14} aria-hidden="true" /></a>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </section>

      <section id="xronologiya" className={styles.timelineSection} aria-labelledby="timeline-heading">
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2 id="timeline-heading">Islohotlar xronologiyasi</h2>
            <p className={styles.intro}>Suvga oid qarorlar, tashabbuslar va e’lon qilingan natijalarni yil yoki mavzu bo‘yicha toping.</p>
          </div>
          <WaterTimeline catalog={catalog} />
        </div>
      </section>

      <section id="hujjatlar" className={`${styles.wrap} ${styles.section}`} aria-labelledby="documents-heading">
        <div className={styles.sectionHead}>
          <h2 id="documents-heading">Farmonlar, qarorlar va qonunlar</h2>
          <p className={styles.intro}>Qabul qilingan hujjatlar va ularning LexUZdagi holati. Tekshirish sanasi har bir hujjat tafsilotida berilgan.</p>
        </div>
        <WaterDocuments catalog={catalog} />
      </section>

      <section id="korsatkichlar" className={styles.metricsSection} aria-labelledby="metrics-heading">
        <div className={`${styles.wrap} ${styles.section}`}>
          <div className={styles.sectionHead}>
            <h2 id="metrics-heading">Suv sohasi raqamlarda</h2>
            <p className={styles.intro}>Har bir ko‘rsatkich o‘z hududi, davri va hisobot manbasi bilan berilgan.</p>
          </div>
          <WaterMetrics catalog={catalog} />
        </div>
      </section>

      <section id="manbalar" className={`${styles.wrap} ${styles.section} ${styles.sources}`} aria-labelledby="sources-heading">
        <div>
          <h2 id="sources-heading">Manbalar va tekshirish usuli</h2>
          <p className={styles.intro}>To‘plamga Prezident rasmiy sayti, LexUZ va Suv xo‘jaligi vazirligi e’lon qilgan tanlangan materiallar kiritildi. Tarixiy hujjatlar voqea davridagi matn bo‘yicha yoritildi. Natijalar manbadagi hisobot davri bilan berildi.</p>
          <p>Kontent <time dateTime={coverage.checked}>{formatDate(coverage.checked)}</time> kuni tekshirildi. To‘plam <time dateTime={coverage.through}>{formatDate(coverage.through)}</time>gacha e’lon qilingan materiallarni qamrab oladi.</p>
          <p>Oxirgi yangilanish · <time dateTime={coverage.updated}>{formatDate(coverage.updated)}</time></p>
          <p id="portrait-attribution">Portret muallifi <a className={styles.textLink} href={portrait.sourceUrl}>O‘zbekiston Respublikasi Prezidenti Matbuot xizmati</a>. Rasm sahifaga mos qirqimda ko‘rsatiladi. <a className={styles.textLink} href={portrait.licenseUrl}>CC BY-SA 4.0 litsenziyasi</a>.</p>
          <p className={styles.projectCredit}>O‘zbekiston Prezidenti profili · Mustaqil axborot loyihasi. Bo‘limni loyiha jamoasi tayyorlagan.</p>
        </div>
        <div><WaterSources catalog={catalog} /></div>
      </section>
    </div>
  );
}
