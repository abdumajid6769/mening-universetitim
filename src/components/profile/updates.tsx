import {publicUpdates,feeds} from "@/lib/monitor"
import {watchText,kinds} from "@/lib/monitor-text"
import {accessPresidentDatabase} from "@/lib/president-water-db"
import {regions,slug,type Language} from "@/lib/atlas-model"
import {matchesText} from "@/lib/president-water"
import {Link} from "@/i18n/navigation"
import "./updates.css"

export function Updates({locale,filters}:{locale:Language,filters?:Record<string,string|string[]|undefined>}){
 const items=accessPresidentDatabase(publicUpdates),t=watchText(locale)
 const get=(k:string)=>typeof filters?.[k]==="string"?filters[k].slice(0,120):""
 const names=Object.fromEntries(regions.map(r=>[r.id,r.names[locale]]))
 const options:Record<string,string[][]>={year:[...new Set(items.map(d=>d.date.slice(0,4)))].map(y=>[y,y]),source:feeds.map(f=>[f.id,f.name]),region:Object.entries(names),kind:kinds.map(k=>[k,t[k]])}
 const list=filters?items.filter(d=>(!get("year")||d.date.startsWith(get("year")))&&["source","kind","region","date"].every(k=>!get(k)||get(k)===d[k as keyof typeof d])&&matchesText(get("q"),[d.title,d[locale==="uz"?"title":locale],d.summary,d.number,d.name,t[d.kind],names[d.region],d.date].join(" "))):items.slice(0,3)
 return <section className="watch">
 {filters?<form method="get" role="search" className="watch-form">
 <label>{t.q}<input type="search" name="q" maxLength={120} defaultValue={get("q")}/></label>
 <label>{t.date}<input type="date" name="date" defaultValue={get("date")}/></label>
 {Object.entries(options).map(([key,values])=><label key={key}>{t[key]}<select name={key} defaultValue={get(key)}><option value="">{t.all}</option>{values.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>)}
 <button>{t.q}</button><Link href="/updates">{t.reset}</Link></form>:<h2><Link href="/updates">{t.updates} →</Link></h2>}
 {!list.length&&<p role="status">{items.length?t.none:t.empty}</p>}
 <div className="watch-grid">{list.map(d=>{
 const translated=locale==="uz"?"":d[locale],ref=locale==="uz"?"":d[locale==="ru"?"ruUrl":"enUrl"]
 const title=<a href={d.url} lang={translated?locale:"uz"}>{translated||d.title}</a>
 return <article key={d.id} id={d.id}>
 <small><time dateTime={d.date}>{d.date}</time> · {t[d.kind]} {d.number}</small>
 {filters?<h2>{title}</h2>:<h3>{title}</h3>}
 {locale!=="uz"&&<p>{!translated?t.untranslated:ref&&new URL(ref).origin===new URL(d.url).origin?<a href={ref}>{t.official} ↗</a>:t.independent}</p>}
 {locale==="uz"&&d.summary&&<p>{d.summary}</p>}
 <p>{t.region} · {names[d.region]?<Link href={"/regions/"+slug(d.region)}>{names[d.region]}</Link>:t.unknown}</p>
 <a href={d.url}>{d.name} · {t.open} ↗</a>
 <small>{t.found} · {new Date(d.found).toLocaleString(locale,{timeZone:"Asia/Tashkent"})} (UTC+5) · {t[d.via]}</small>
 {!!d.links.length&&<div>{t.links}{d.links.map(path=><Link className="digest-row" key={path} href={path}>{path} →</Link>)}</div>}
 </article>
 })}</div></section>
}
