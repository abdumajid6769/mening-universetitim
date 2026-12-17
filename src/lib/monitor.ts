import type {DatabaseSync as DB} from "node:sqlite"
import {randomUUID,createHash} from "node:crypto"
export const regionalFeeds=[["qoraqalpogiston","Qoraqalpog‘iston","karakalpakstan"],["andijon","Andijon","andijan"],["buxoro","Buxoro","buxoro"],["jizzax","Jizzax","jizzax"],["qashqadaryo","Qashqadaryo","qashqadaryo"],["navoiy","Navoiy","navoi"],["namangan","Namangan","namangan"],["samarqand","Samarqand","samarqand"],["surxondaryo","Surxondaryo","surxondaryo"],["sirdaryo","Sirdaryo","sirdaryo"],["toshkent-viloyati","Toshkent viloyati","toshvil"],["fargona","Farg‘ona","ferghana"],["xorazm","Xorazm","xorazm"],["toshkent-shahri","Toshkent shahri","toshkent"]].map(([id,label,site])=>({id,name:"Gov.uz · "+label,url:"https://gov.uz/oz/"+site+"/news/news",path:new RegExp("^/oz/"+site+"/news/view/[0-9]+$")}))
export const feeds=[
 {id:"lex",name:"Lex.uz",url:"https://lex.uz/uz/rss",path:/^\/uz\/docs\/-\d+$/},
 {id:"president",name:"President.uz",url:"https://president.uz/oz",path:/^\/oz\/lists\/view\/\d+$/},
 {id:"gov",name:"Gov.uz",url:"https://gov.uz/oz/news/news",path:/^\/oz\/news\/view\/\d+$/},
 {id:"water",name:"Gov.uz · Suv xo‘jaligi vazirligi",url:"https://gov.uz/oz/suvchi/news/news",path:/^\/oz\/suvchi\/news\/view\/\d+$/},
 ...regionalFeeds,
 {id:"stat",name:"Stat.uz",url:"https://stat.uz/uz/",path:/^\/uz\/matbuot-markazi\/qo-mita-yangiliklar\/\d+[-a-z0-9]+$/}
]
export type Feed=typeof feeds[number]
export type Story={title:string,date:string,number:string,url:string,kind:string,body:string,notice:string,verified:boolean,region:string,summary:string,found:string,links:string[],ru:string,en:string,ruUrl:string,enUrl:string,via:string}
type Row={id:string,source:string,url:string,number:string,digest:string,state:string,revision:number,draft:string,live:string|null}
export function canonical(f:Feed,raw:string){
 try{const u=new URL(raw,f.url)
 if(u.origin!==new URL(f.url).origin||u.username||u.password||!f.path.test(u.pathname)||u.search)return ""
 return u.origin+u.pathname
 }catch{return ""}
}
export function clean(s:string){return s.normalize("NFKC").toLowerCase().replace(/['‘’ʻʼ]/g,"").replace(/\s+/g," ").trim()}
export function water(s:string){
 if(/tabrig|bayram|xodimlari|mukofot|tayinlandi|tavallud|sport musobaq|tanlovi|vakansiya|kitobxon/i.test(clean(s.split("\n")[0])))return false
return /(?:suv (?:x[oö]jaligi|resurs|ombor|taminot|tarmoq|tej|tanqis|havza|boshqaruv|inshoot|quvur|kodeksi)|suvni (?:tej|boshqar)|suvdan (?:oqilona|samarali)|suvga (?:ehtiyoj|talab)|ichimlik suv|oqova suv|irrigatsiya|melioratsiya|su[gğ]ori|nasos stansi|kanal.{0,32}beton|transchegaraviy suv|gidrotexnika)/u.test(clean(s))
}
export function ready(f:Feed,d:Story){
return !!canonical(f,d.url)&&d.verified&&!!d.body.trim()&&water(d.title)&&!d.notice&&d.title.length<=420&&d.title.length>=8&&!/[<>\u0000-\u001f]/.test(d.title)&&/^\d{4}-\d\d-\d\d$/.test(d.date)&&Number.isFinite(Date.parse(d.date))&&new Date(d.date).toISOString().slice(0,10)===d.date&&d.date<=new Date().toISOString().slice(0,10)&&(!d.number||/^(?:[A-Z‘ʻ’ʼ]{1,6}-)?\d{1,7}(?:-\d+)?$/u.test(d.number))&&(f.id!=="lex"||!!d.number)
}
export function atomic<T>(db:DB,fn:()=>T){
 db.exec("PRAGMA busy_timeout=5000;BEGIN IMMEDIATE")
 try{const result=fn();db.exec("COMMIT");return result}catch(e){db.exec("ROLLBACK");throw e}
}
export const now=()=>new Date().toISOString()
export function config(db:DB,id:string){
 const row=db.prepare("SELECT config FROM president_watch WHERE id=?").get(id)
 return {enabled:false,auto:false,minutes:30,success:"",next:0,failures:0,error:"",requested:false,baseline:"",cursor:0,until:0,owner:"",paused:true,...JSON.parse(String(row?.config||"{}"))}
}
export function setConfig(db:DB,id:string,value:object){
 db.prepare("INSERT INTO president_watch VALUES(?,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config").run(id,JSON.stringify(value))
}
export function log(db:DB,actor:string,source:string,action:string,item="",detail:object={}){
 db.prepare("INSERT INTO president_watch_log(at,actor,source,action,item,detail) VALUES(?,?,?,?,?,?)").run(now(),actor,source,action,item,JSON.stringify(detail))
}
function snapshot(db:DB,row:Row,actor:string,action:string){
 db.prepare("INSERT INTO president_updates VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET number=excluded.number,digest=excluded.digest,state=excluded.state,revision=excluded.revision,draft=excluded.draft,live=excluded.live").run(row.id,row.source,row.url,row.number,row.digest,row.state,row.revision,row.draft,row.live)
 log(db,actor,row.source,action,row.id,{draft:row.draft,revision:row.revision})
}
function publish(d:Story,via:string){
 const excerpt=d.body.split(/\n|(?<=\.)\s/).find(s=>s.length>=30&&s.length<=180&&water(s)&&!/[\d<>%]|kuchini|bekor|tasdiq/i.test(s))
 return JSON.stringify({...d,summary:d.summary||excerpt||"",body:undefined,via})
}
export function ingest(db:DB,f:Feed,input:Story){
 const url=canonical(f,input.url)
 if(!url)throw Error("domain")
 const prev=db.prepare("SELECT * FROM president_updates WHERE url=?").get(url) as Row|undefined
 if(!prev&&!water(input.title+"\n"+input.body.slice(0,600)))return "irrelevant"
 const d={...input,url,found:prev?JSON.parse(prev.draft).found:now(),links:[],ru:"",en:"",ruUrl:"",enUrl:"",summary:"",via:""}
 const digest=createHash("sha256").update(JSON.stringify([d.title,d.body,d.date,d.notice,d.number,d.verified])).digest("hex")
 if(prev?.digest===digest)return "duplicate"
 const same=db.prepare("SELECT id FROM president_updates WHERE digest=? OR (number<>'' AND number=? AND substr(json_extract(draft,'$.date'),1,4)=?)").get(digest,d.number,d.date.slice(0,4))
 const existing=db.prepare("SELECT 1 FROM president_sources WHERE url=? UNION ALL SELECT 1 FROM president_documents WHERE json_extract(content,'$.currentUrl')=? OR (json_extract(content,'$.number')=? AND ?<>'') UNION ALL SELECT 1 FROM president_strategies WHERE json_extract(live,'$.source')=? OR (json_extract(live,'$.number')=? AND ?<>'')").get(url,url,d.number,d.number,url,d.number,d.number)
 if(!prev&&same){log(db,"worker",f.id,"duplicate",String(same.id),{url});return "duplicate"}
 const c=config(db,f.id)
 const baseline=!c.baseline||d.date<=c.baseline.slice(0,10)
 const auto=!prev&&!existing&&!baseline&&c.enabled&&c.auto&&!config(db,"global").paused&&ready(f,d)
 const state=d.notice?"notice":prev?"changed":existing?"baseline":auto?"auto":!ready(f,d)?"draft":baseline?"baseline":"draft"
 const row={id:prev?.id||randomUUID(),source:f.id,url,number:d.number,digest,state,revision:(prev?.revision||0)+1,draft:JSON.stringify(d),live:auto?publish(d,"auto"):prev?.live??null}
 snapshot(db,row,"worker",state)
 return state
}
export function publicUpdates(db:DB){
 return db.prepare("SELECT id,source,live FROM president_updates WHERE live IS NOT NULL ORDER BY json_extract(live,'$.date') DESC,id").all().flatMap(r=>{
 const f=feeds.find(x=>x.id===r.source),d=JSON.parse(String(r.live)) as Story
 return f&&canonical(f,d.url)===d.url?[{...d,id:String(r.id),source:f.id,name:f.name}]:[]
 })
}
export function board(db:DB){
 const sources=feeds.map(f=>({id:f.id,name:f.name,...config(db,f.id)}))
 const rows=db.prepare("SELECT id,source,state,revision,draft,live IS NOT NULL online FROM president_updates ORDER BY rowid DESC").all().map(r=>({...r,draft:{...JSON.parse(String(r.draft)),body:undefined}}))
 const logs=db.prepare("SELECT id,at,source,action,item,CASE WHEN item='' THEN detail ELSE '{}' END detail FROM president_watch_log ORDER BY id DESC LIMIT 100").all()
 return {sources,rows,logs,paused:config(db,"global").paused}
}
export function history(db:DB,id:string){
 const records=db.prepare("SELECT id,at,action,detail FROM president_watch_log WHERE item=? AND action!='duplicate' ORDER BY id DESC").all(id)
 const versions=records.map(r=>({id:Number(r.id),at:String(r.at),action:String(r.action),d:JSON.parse(JSON.parse(String(r.detail)).draft) as Story}))
 return versions.map(({id,at,action,d},i)=>{
 const old=versions[i+1]?.d
 const a=new Set(old?.body.split("\n")),b=new Set(d.body.split("\n"))
 return {id,at,action,title:d.title,notice:d.notice,removed:[...a].filter(s=>!b.has(s)),added:old?[...b].filter(s=>!a.has(s)):[]}
 })
}
export function change(db:DB,x:Record<string,unknown>,actor:string){
 return atomic(db,()=>{
 const op=String(x.operation),id=String(x.id)
 if(op==="stop"||op==="resume"){setConfig(db,"global",{paused:op==="stop"});log(db,actor,"global",op);return {ok:true}}
 const f=feeds.find(f=>f.id===id)
 if(f&&(op==="settings"||op==="check")){
 const c=config(db,id)
 if(op==="check"){if(!c.enabled)throw Error("disabled");c.requested=true}
 else{
 const minutes=Number(x.minutes)
 if(!Number.isInteger(minutes)||minutes<5||minutes>10080)throw Error("interval")
 c.minutes=minutes;c.enabled=x.enabled===true;c.auto=x.auto===true
 if(!c.failures)c.next=c.success?Date.parse(c.success)+60000*minutes:0
 }
 setConfig(db,id,c);log(db,actor,id,op,"",{minutes:c.minutes,enabled:c.enabled,auto:c.auto});return {ok:true}
 }
 const row=db.prepare("SELECT * FROM president_updates WHERE id=?").get(id) as Row|undefined
 if(!row||row.revision!==x.revision)throw Error("revision")
 const source=feeds.find(f=>f.id===row.source)!
 let d=JSON.parse(row.draft) as Story
 if(op==="save"){
 for(const k of ["summary","ru","en","ruUrl","enUrl","region"] as const){
 const s=x[k]
 if(typeof s!=="string"||s.length>750||/[<>\u0000-\u001f]/.test(s))throw Error("value")
 if(k.endsWith("Url")&&s){const u=new URL(s);if(u.origin!==new URL(source.url).origin||u.username||u.password||u.search||!u.pathname.startsWith("/"+k.slice(0,2)+"/"))throw Error("translation")}
 d[k]=s.trim()
 }
 if(!Array.isArray(x.links)||x.links.length>15||x.links.some(l=>typeof l!=="string"||!/^\/(?:water-reforms|strategies|regions|documents|timeline|statistics|analytics)(?:\/[a-z0-9-]{1,110})?$/.test(l)||l.includes("editor")))throw Error("links")
 d.links=x.links;row.state="draft"
 }else if(op==="approve"){
 if(!ready(source,d)||db.prepare("SELECT id FROM president_updates WHERE id<>? AND live IS NOT NULL AND (digest=? OR (number<>'' AND number=? AND substr(json_extract(live,'$.date'),1,4)=?))").get(row.id,row.digest,d.number,d.date.slice(0,4)))throw Error("review")
 row.state="editor";row.live=publish(d,"editor")
 }else if(op==="restore"){
 const old=db.prepare("SELECT detail FROM president_watch_log WHERE item=? AND id=? AND action!='duplicate'").get(id,Number(x.version))
 if(!old)throw Error("version")
 const prev=JSON.parse(JSON.parse(String(old.detail)).draft)
 d={...d,summary:prev.summary,links:prev.links,region:prev.region,ru:prev.ru,en:prev.en,ruUrl:prev.ruUrl,enUrl:prev.enUrl}
 row.state="draft"
 }else if(["reject","archive","withdraw"].includes(op)){row.state=op;row.live=null}
 else throw Error("operation")
 row.draft=JSON.stringify(d);row.revision++;snapshot(db,row,actor,op)
 return {ok:true}
 })
}
