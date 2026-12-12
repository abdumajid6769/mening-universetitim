import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localizedWater } from "@/lib/localized-water";
import { EventDetails } from "@/components/profile/water-timeline";
import styles from "@/components/profile/president-water.module.css";

export default async function Detail({params}: {params: Promise<{locale:string;id:string}>}) {
  const {locale,id}=await params;
  const event=localizedWater(locale).getReform(id);
  if(!event) notFound();
  const t=await getTranslations();
  return <div className={styles.page}><article className="page-wrap edition story">
    <nav><Link href="/">{t("nav.home")}</Link> / <Link href="/water-reforms">{t("sections.water-reforms.title")}</Link> / {event.date}</nav>
    <h1>{event.title}</h1>
    <strong>{t(`water.kinds.${event.kind}`)} · {event.region}</strong>
    <p>{event.summary}</p>
    <EventDetails event={event}/>
    <a href={event.source.url}>{t("water.official")} · {event.source.name}</a>
  </article></div>
}