import {words} from "@/lib/strategy-text"
import {headers} from "next/headers"
import type {Metadata} from "next"
import {routing,openGraphLocales} from "@/i18n/routing"
import {getTranslations} from "next-intl/server"
import {atlasText} from "./atlas-text"
import {areaBySlug,slug} from "./atlas-model"
export function origin(){return new URL(process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000").origin}
export function metadataFor(language:string,path:string,title:string,description:string):Metadata{
 const locale=routing.locales.find(l=>l===language)??"uz"
 const url=origin()+"/"+locale+path
 const languages=Object.fromEntries(routing.locales.map(l=>[l,origin()+"/"+l+path]))
 return {title,description,alternates:{canonical:url,languages:{...languages,"x-default":languages.uz}},
 openGraph:{type:"website",title,description,url,locale:openGraphLocales[locale],images:[origin()+"/images/portrait.webp"]},
 twitter:{card:"summary",title,description,images:[origin()+"/images/portrait.webp"]}}
}
export function atlasMeta(analytics:boolean){
 return async ({params}:{params:Promise<{locale:string;slug?:string}>})=>{
 const p=await params
 const lang=routing.locales.find(l=>l===p.locale)??"uz"
 const t=atlasText(lang),area=areaBySlug(p.slug||"")
 const title=area?area.names[lang]+" · "+t.title:analytics?t.overview:t.title
 const description={uz:"Hududlar kesimida islohotlar, yillik ko‘rsatkichlar va ularning manbalarini solishtiring.",ru:"Сравните реформы, годовые показатели и источники данных по регионам.",en:"Compare regional reforms, annual figures and their sources."}
 return metadataFor(lang,analytics?"/analytics":"/regions"+(area?"/"+slug(area.id):""),title,title+". "+description[lang])
 }
}
export async function Schema({locale,path,title}:{locale:string;path:string;title:string}){
 const t=await getTranslations({locale:locale==="ru"||locale==="en"?locale:"uz"})
 const root=origin()+"/"+locale
 const items=[[t("nav.home"),root]]
 if(path.startsWith("/strategies/"))items.push([words(locale)("name"),root+"/strategies"])
 if(path.startsWith("/regions/"))items.push([atlasText(locale==="ru"||locale==="en"?locale:"uz").map,root+"/regions"])
 if(path.startsWith("/water-reforms/"))items.push([t("sections.water-reforms.title"),root+"/water-reforms"])
 if(path)items.push([title,root+path])
 const data={"@context":"https://schema.org","@type":path?"WebPage":"WebSite",name:title,url:root+path,inLanguage:locale,...(path&&{breadcrumb:{"@type":"BreadcrumbList",itemListElement:items.map(([name,item],i)=>({"@type":"ListItem",position:i+1,name,item}))}})}
 return <script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replaceAll("<","\\u003c")}}/>
}