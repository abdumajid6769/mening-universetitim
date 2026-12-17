import {parseDocument,DomUtils as dom} from "htmlparser2"
import {canonical,clean,water,regionalFeeds} from "../src/lib/monitor.ts"
const text=e=>e?dom.textContent(e).replace(/\s+/g," ").trim():""
const tags=(root,name)=>dom.getElementsByTagName(name,root)
const iso=s=>s?.match(/^(\d\d)[./](\d\d)[./](\d{4})/)?.slice(1).reverse().join("-")||""
function flight(root){
 // Decode only the JSON argument of a Next.js data chunk. Never evaluate script.
 return tags(root,"script").flatMap(el=>{
 const s=dom.textContent(el).trim().match(/^self\.__next_f\.push\((\[.*\])\);?$/s)
 if(!s)return []
 try{const a=JSON.parse(s[1]);return typeof a[1]==="string"?[a[1]]:[]}catch{return []}
 }).join("")
}
function government(root,f){
 const data=flight(root),out=[]
 for(const m of data.matchAll(/"id":(\d+),"category_id":\d+,"date":"(\d{4}-\d\d-\d\d) [^"]+","title":("(?:[^"\\]|\\.)*")/g)){
 out.push({url:f.url.replace(/news$/, "view/"+m[1]),title:JSON.parse(m[3]),date:m[2]})
 }
 return out
}
export const adapters={
 lex(root){return tags(root,"item").map(i=>{
 const desc=text(tags(i,"description")[0])
 return {url:text(tags(i,"link")[0]),title:text(tags(i,"title")[0]),date:iso(desc.match(/sana (\d\d\.\d\d\.\d{4})/i)?.[1]),number:desc.match(/№\s*(\S+)/)?.[1]?.replace(/\.$/,"")||"",desc}
 })},
 president(root){return tags(root,"a").map(a=>({url:a.attribs.href,title:text(a)}))},
 gov:(root,f)=>government(root,f),
 water:(root,f)=>government(root,f),
 ...Object.fromEntries(regionalFeeds.map(f=>[f.id,root=>government(root,f)])),
 stat(root){return tags(root,"a").map(a=>({url:a.attribs.href,title:text(a)}))}
}
export function listing(f,html){
 const root=parseDocument(html,{xmlMode:f.id==="lex"}),links=new Map()
 for(const r of adapters[f.id](root,f)){
 if(!r.url||!r.title||r.title.length>900)continue
 const url=canonical(f,r.url)
 if(url&&!links.has(url))links.set(url,{...r,url})
 }
 if(!links.size)throw Error("format")
 return [...links.values()]
}
function kind(s,f){
 const t=clean(s)
 for(const [name,re] of Object.entries({decree:/farmoni/,order:/farmoyish/,cabinet:/vazirlar mahkamasining qarori/,decision:/qarori/,command:/buyru[gğ]/,strategy:/strategiya|konsepsiya/,program:/dasturi/,project:/loyiha/,task:/topshiriq/,reform:/islohot/}))if(re.test(t))return name
 return f.id==="stat"?"statistics":f.id==="lex"?"document":"news"
}
export function parseArticle(f,r,html){
 const root=parseDocument(html),meta=k=>tags(root,"meta").find(e=>e.attribs.property===k)?.attribs.content
 const heading=text(tags(root,"title")[0])
 let title=heading,date="",number="",verified=false,notice="",lines=[]
 const paras=tags(root,"p").map(text).filter(Boolean)
 if(f.id==="lex"){
 const m=heading.match(/^(\S+?)-(?:сон|son)\s+(\d\d\.\d\d\.\d{4})\.?\s+(.+)$/iu)
 if(m){title=m[3];number=m[1];date=iso(m[2])}
 lines=tags(root,"div").filter(e=>/^-\d+$/.test(e.attribs.id||"")&&e.attribs.name===e.attribs.id).map(text).filter(Boolean)
 const visible=clean(dom.innerText(root))
 if(/hujjat (?:oz )?kuchini yoqotgan|hujjat bekor qilingan/.test(visible))notice="revoked"
 else if(/ozgartirish (?:va|kirit)|bekor qilish|kuchini yoqotgan deb/.test(clean(title)))notice="amendment"
 verified=!!m&&!!lines.length&&date===r.date&&number===r.number
 }else if(new URL(f.url).hostname==="gov.uz"){
 const raw=flight(root)
 const m=raw.match(/"view":\{"data":\{"id":(\d+),[^{}]{0,700}?"date":"(\d{4}-\d\d-\d\d) /)
 date=m?.[2]||""
 verified=!!m&&r.url.endsWith("/"+m[1])&&date===r.date&&meta("og:url")===r.url
 lines=paras.filter(t=>t.length>35)
 const summary=raw.match(/"anons":("(?:[^"\\]|\\.)*")/)
 if(summary)lines.unshift(text(parseDocument(JSON.parse(summary[1]))))
 }else{
 date=iso(paras.find(t=>/^\d\d[./]\d\d[./]\d{4}$/.test(t)))
 lines=paras.filter(t=>t.length>40)
 verified=!!date&&(f.id==="stat"||meta("og:url")===r.url)
 }
 const body=lines.join("\n")
 if(body.length>600000)throw Error("size")
 const listed=!!r.title&&clean(title)===clean(r.title)
 const link=tags(root,"link").find(e=>e.attribs.rel==="canonical")?.attribs.href
 verified=verified&&listed&&!!body&&(!link||canonical(f,link)===r.url)&&(!meta("og:title")||clean(meta("og:title"))===clean(heading))
 if(f.id!=="lex"){
 const codes=new Set(title.match(/(?:PF|PQ|VMQ|O[‘ʻʼ’]RQ)-\d+/g)||[])
 number=[...codes][0]||""
 if(codes.size>1||/№/.test(title))verified=false
 }
 return {url:r.url,title:title||r.title,date,number,kind:kind((r.desc||"")+" "+title,f),body,notice,verified,region:regionalFeeds.some(x=>x.id===f.id)?f.id:""}
}
export function candidates(db,f,items,cursor){
 const targets=items.filter(x=>water(x.title))
 if(f.id==="lex"){
 const known=db.prepare("SELECT json_extract(content,'$.currentUrl') url FROM president_documents WHERE archived=0 UNION SELECT json_extract(live,'$.source') FROM president_strategies WHERE live IS NOT NULL").all()
 const previous=db.prepare("SELECT url,draft FROM president_updates WHERE source='lex'").all()
 const watch=new Map()
 for(const x of known){
 const u=new URL(x.url)
 if(!/^(www\.)?lex\.uz$/.test(u.hostname))continue
 const key=u.pathname.match(/\/(?:docs|acts|mact)\/-?(\d+)$/)?.[1]
 if(key)watch.set("https://lex.uz/uz/docs/-"+key,{watch:true})
 }
 for(const x of previous)watch.set(x.url,{...JSON.parse(x.draft),watch:true})
 const rotation=[...watch].map(([url,r])=>({...r,url}))
 if(rotation.length&&!targets.some(t=>t.url===rotation[cursor%rotation.length].url))targets.unshift(rotation[cursor%rotation.length])
 }
 return targets.filter((t,i)=>targets.findIndex(x=>x.url===t.url)===i)
}
