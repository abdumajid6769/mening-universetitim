import {published} from "@/lib/cms"
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { localizedWater } from "@/lib/localized-water";
import { Link } from "@/i18n/navigation";
import { ProfileHero } from "@/components/profile/profile-hero";
import { ArrowUpRight, FileText, Droplets, Waves, Sprout } from "lucide-react";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";


type HomeProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: HomeProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  await connection()
  const config=published("settings"),meta=await pageMetadata(locale)
  const title=config["seo."+locale],description=config["summary."+locale]
  return {...meta,title,description,openGraph:{...meta.openGraph,title,description}};
}

export default async function HomePage({ params }: HomeProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();
  const db = localizedWater(locale);
  const { coverage } = db.getProfile();
  const w = await getTranslations("water");
  const t = await getTranslations("home");
  const sections = await getTranslations("sections");
  const events = db.getReforms();
  const docs = db.getDocuments();
  const sources = new Map<string,string>();
  for (const { source } of events) {
    const host = new URL(source.url).hostname.replace(/^www\./,"");
    if (!sources.has(host)) sources.set(host, source.url);
  }
  const config=published("settings"), featured=config.featured.split(",");
  const date = new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"});
  function heading(title:string,href:string) {
    return <div className="block-title"><h2>{title}</h2><Link href={href} aria-label={title+" · "+t("all")}>{t("all")} <ArrowUpRight size={18} aria-hidden="true"/></Link></div>;
  }
  return <>
    <ProfileHero config={config} locale={locale} years={coverage.from+"–"+coverage.to}/>
    <div className="page-wrap digest" id="profile-sections">
      <section>
        {heading(w("results"),"/statistics")}
        <div className="cards">
          {db.getMetrics().filter(r=>r.kind==="result"&&(!config.metrics||config.metrics.split(",").includes(r.metric.id))).slice(0,3).map(({metric})=>
            <Link className="paper" key={metric.id} href={"/statistics?metrics_id="+encodeURIComponent(metric.id)}>
              <span className="figure">{metric.value.toLocaleString(locale)} <small>{metric.unit}</small></span>
              <strong>{metric.label}</strong><span className="period">{metric.period}</span>
            </Link>)}
        </div>
      </section>
      <section>
        {heading(t("featured"),"/water-reforms")}
        <div className="cards">
          {featured.map((id,i)=>{
            const event=events.find(e=>e.id===id);
            const Icon=[Waves,Droplets,Sprout][i];
            return event && <Link key={id} className="paper feature" href={"/water-reforms/"+id}>
              <Icon aria-hidden="true"/><h3>{event.title}</h3>
              <span className="period">{event.document?.number} · {date.format(new Date(event.date))}</span>
            </Link>;
          })}
        </div>
      </section>
      <div className="digest-columns">
        <section>{heading(t("latest"),"/water-reforms")}
          {events.slice(0,3).map(r=><Link className="digest-row" key={r.id} href={"/water-reforms/"+r.id}>
            <time dateTime={r.date}>{date.format(new Date(r.date))} · {w(`kinds.${r.kind}`)}</time>{r.title}
          </Link>)}
        </section>
        <section>{heading(sections("documents.title"),"/documents")}
          {docs.slice(0,3).map(({id,document:d,date:day})=><Link className="digest-row" key={id} href={"/documents?documents_q="+encodeURIComponent(d.number)}>
            <time dateTime={day}><FileText size={16} aria-hidden="true"/>{d.number} · {date.format(new Date(day))}</time>{d.title}
          </Link>)}
        </section>
      </div>
      <section>{heading(t("sources"),"/sources")}
        <div className="authority">{[...sources].map(([host,url])=><a href={url} key={host}>{host}<ArrowUpRight size={16} aria-hidden="true"/></a>)}</div>
        <p className="period">{w("updated")} · <time dateTime={coverage.updated}>{date.format(new Date(coverage.updated))}</time></p>
      </section>
    </div>
  </>;
}
