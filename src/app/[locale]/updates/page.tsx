import {setRequestLocale} from "next-intl/server"
import {metadataFor,Schema} from "@/lib/seo"
import {language} from "@/lib/strategy-model"
import {watchText} from "@/lib/monitor-text"
import {Updates} from "@/components/profile/updates"
type Params=Promise<{locale:string}>
export const dynamic="force-dynamic"
export async function generateMetadata({params}:{params:Params}){
const l=language((await params).locale),t=watchText(l)
return metadataFor(l,"/updates",t.updates,t.updates+" · "+t.source+" · "+t.date)
}
export default async function Page({params,searchParams}:{params:Params,searchParams:Promise<Record<string,string|string[]|undefined>>}){
const l=language((await params).locale),t=watchText(l)
setRequestLocale(l)
return <div className="page-wrap edition story"><Schema locale={l} path="/updates" title={t.updates}/><h1>{t.updates}</h1><Updates locale={l} filters={await searchParams}/></div>
}
