import { cabinet } from "@/data/government-document";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { localizedWater } from "@/lib/localized-water";
import { matchesText, indexReforms } from "@/lib/president-water";
import type {Section} from "@/lib/sections";

export default async function Search({params, searchParams}: {
  params:Promise<{locale:string}>; searchParams:Promise<{q?:string}>
}) {
  const {locale}=await params;
  const raw=(await searchParams).q;
  const q=typeof raw==="string"?raw.trim().slice(0,120):"";
  const t=await getTranslations();
  const groups=new Map<Section,{title:string;href:string}[]>();
  function add(section:Section,title:string,body:string,href="/"+section){
    if(!matchesText(q,title+" "+body))return;
    const rows=groups.get(section)??[];
    rows.push({title,href});
    groups.set(section,rows);
  }
  if(q){
    const db=localizedWater(locale);
    const b=db.getProfile().biography;
    add("biography",b.fullName,[b.birthDate,b.birthplace,b.intro,b.specialty,b.education].join(" "));
    for(const item of b.career)add("career",item.period+" · "+item.text,b.fullName);
    for(const item of b.presidency)add("timeline",item.date+" · "+item.text,b.fullName);
    for(const {event,text} of indexReforms(db.getReforms(),db.messages.topics))
      add("water-reforms",event.title,text+" "+event.date,"/water-reforms/"+encodeURIComponent(event.id));
    const documents=db.getDocuments();
    if(documents.some(row=>row.id===cabinet.reform)) add("documents",cabinet.number+" · "+db.messages.cabinetTitle,cabinet.date+" "+db.messages.government,"/documents?documents_kind=government");
    for(const {document:d,date} of documents)
      add("documents",d.number+" · "+d.title,date,"/documents?documents_q="+encodeURIComponent(d.number));
    for(const {metric:m,region} of db.getMetrics())
      add("statistics",m.label+" · "+m.value+" "+m.unit,m.period+" "+region,"/statistics?metrics_id="+encodeURIComponent(m.id));
    for(const s of db.getSources())add("sources",s.label,s.name,s.url);
  }
  return <section className="page-wrap edition story">
    <nav><Link href="/">{t("nav.home")}</Link> / {t("nav.search")}</nav>
    <h1>{t("nav.search")}</h1>
    <form role="search" method="get"><input type="search" name="q" maxLength={120} aria-label={t("nav.search")} defaultValue={q}/><button>{t("nav.search")}</button></form>
    {q&&!groups.size&&<p>{t("nav.empty")}</p>}
    {[...groups].map(([section,items])=><section key={section}>
      <h2>{t(`sections.${section}.title`)} · {items.length}</h2>
      {items.map(({title,href},i)=>href.startsWith("/")?<Link key={i} className="entry" href={href}>{title}</Link>:<a key={i} className="entry" href={href}>{title}</a>)}
    </section>)}
  </section>
}