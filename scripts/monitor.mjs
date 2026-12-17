import {DatabaseSync} from "node:sqlite"
import {randomUUID} from "node:crypto"
import {Resolver} from "node:dns/promises"
import {request} from "node:https"
import {pathToFileURL} from "node:url"
import {setTimeout as wait} from "node:timers/promises"
import robots from "robots-parser"
import {publicV4} from "../src/lib/link-check.ts"
import {feeds,atomic,config,setConfig,log,now,ingest,canonical} from "../src/lib/monitor.ts"
import {listing,candidates,parseArticle} from "./monitor-adapters.mjs"
const agent="WaterUpdates"
const hosts=new Map(),rulesCache=new Map()
async function fetchBound(url,delay=2500){
 const u=new URL(url),host=u.hostname
 if(!feeds.some(f=>new URL(f.url).origin===u.origin)||u.username||u.password)throw Error("domain")
 if(hosts.get(host)>Date.now())throw Object.assign(Error("http-429"),{until:hosts.get(host)})
 await wait(Math.max(0,(hosts.get(host)||0)+delay-Date.now()))
 hosts.set(host,Date.now())
 const ips=await new Resolver({timeout:3000,tries:1}).resolve4(host)
 if(!ips.length||!ips.every(publicV4))throw Error("address")
 return new Promise((resolve,reject)=>{
 const req=request({hostname:ips[0],servername:host,path:u.pathname+u.search,headers:{Host:host,"User-Agent":agent+"/1.0","Accept-Encoding":"identity"},signal:AbortSignal.timeout(14000)},res=>{
 const status=res.statusCode
 if(status!==200){
 res.destroy()
 const retry=res.headers["retry-after"]
 const until=retry&&(/^\d+$/.test(retry)?Date.now()+Number(retry)*1000:Date.parse(retry))
 if(status===429||status===503)hosts.set(host,Math.max(Date.now()+60000,until||0))
 if(u.pathname==="/robots.txt"&&(status===404||(host==="lex.uz"&&status===302&&res.headers.location==="https://lex.uz/Pages/404.aspx")))return resolve("")
 return reject(Object.assign(Error("http-"+status),{until}))
 }
 if(!/^(?:text\/(?:html|plain|xml)|application\/(?:rss\+xml|xml))/i.test(res.headers["content-type"]||"")){res.destroy();return reject(Error("type"))}
 let n=0
 const chunks=[]
 res.on("data",b=>{n+=b.length;if(n>(u.pathname==="/robots.txt"?512000:4000000))res.destroy(Error("size"));else chunks.push(b)})
 res.on("error",reject)
 res.on("end",()=>resolve(Buffer.concat(chunks).toString("utf8")))
 })
 req.on("error",reject);req.end()
 })
}
export async function collect(db,f,c,get=fetchBound){
 const origin=new URL(f.url).origin
 const robotsUrl=origin+"/robots.txt"
 const rules=(get===fetchBound?rulesCache.get(origin):null)??await get(robotsUrl)
 if(get===fetchBound)rulesCache.set(origin,rules)
 if(rules&&(!/user-agent\s*:/i.test(rules)||/<html/i.test(rules)))throw Error("policy")
 const policy=robots(robotsUrl,rules)
 const delay=Math.max(2500,1000*(policy.getCrawlDelay(agent)||0))
 if(delay>30000)throw Error("policy")
 async function read(url){
 if((url!==f.url&&canonical(f,url)!==url)||policy.isAllowed(url,agent)===false)throw Error("policy")
 return get(url,delay)
 }
 const list=listing(f,await read(f.url))
 const queue=candidates(db,f,list,c.cursor)
 const docs=[],errors=[]
 const selected=queue.length<=8?queue:[...queue.slice(0,4),...Array.from({length:4},(_,i)=>queue[4+(c.cursor*4+i)%(queue.length-4)])]
 for(const item of selected){
 try{
 const data=parseArticle(f,item,await read(item.url))
 if(item.watch)data.verified=!!item.verified&&data.verified
 docs.push(data)
 }catch(e){if(e.until||["http-429","http-503","policy"].includes(e.message))throw e
 errors.push(safe(e))}
 }
 return {docs,errors,total:list.length,matched:queue.length}
}
function safe(e){return /^(domain|address|format|type|size|policy|http-\d+)$/.test(e.message)?e.message:"network"}
export async function run(db,{force=false,reader=collect}={}){
 const owner=randomUUID()
 rulesCache.clear()
 const lease=()=>config(db,"lock")
 if(!atomic(db,()=>{if(lease().until>Date.now())return false
 setConfig(db,"lock",{owner,until:Date.now()+600000});return true}))return false
 try{
 for(const f of feeds){
 const c=atomic(db,()=>{
 const v=config(db,f.id)
 if(lease().owner!==owner||!v.enabled||v.retry>Date.now()||v.last+60000>Date.now()||(!force&&!v.requested&&v.next>Date.now()))return null
 v.last=Date.now();v.requested=false
 setConfig(db,"lock",{owner,until:Date.now()+600000})
 setConfig(db,f.id,v);return v
 })
 if(!c)continue
 let result,error
 try{result=await reader(db,f,c)}catch(e){error=e}
 atomic(db,()=>{
 const v=config(db,f.id)
 if(lease().owner!==owner||!v.enabled)return
 const counts={}
 for(const d of result?.docs||[]){
 const state=ingest(db,f,d);counts[state]=(counts[state]||0)+1
 }
 if(result)v.cursor++
 const problem=error?safe(error):result.errors[0]||""
 if(problem){
 v.failures++;v.error=problem
 v.retry=Math.max(Number(error?.until)||0,Date.now()+Math.min(21600000,300000*2**Math.min(v.failures-1,7)))
 v.next=v.retry
 }else{
 v.success=now();v.baseline||=v.success;v.failures=0;v.error="";v.retry=0;v.next=Date.now()+v.minutes*60000
 }
 setConfig(db,f.id,v)
 const summary={total:result?.total||0,matched:result?.matched||0,read:result?.docs.length||0,counts,error:problem}
 log(db,"worker",f.id,problem?"error":"success","",summary)
 console.log(f.id,JSON.stringify(summary))
 })
 }
 return true
 }finally{atomic(db,()=>{if(lease().owner===owner)setConfig(db,"lock",{until:0})})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const db=new DatabaseSync(process.env.PRESIDENT_DB_PATH||".data/president-water.sqlite")
 try{await run(db,{force:process.argv.includes("--now")})}catch{console.error("Monitoring failed");process.exitCode=1}finally{db.close()}
}
