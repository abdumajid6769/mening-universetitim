import {test} from "node:test"
import assert from "node:assert/strict"
import {DatabaseSync} from "node:sqlite"
import {readFileSync} from "node:fs"
import {feeds,change,board,publicUpdates,history,ingest,canonical,config,setConfig,water} from "../src/lib/monitor.ts"
import {run,collect} from "./monitor.mjs"
import {parseArticle,listing} from "./monitor-adapters.mjs"
const f=feeds[0],record={url:f.url.replace("rss","docs/-90001"),title:"Sinov · Suv resurslarini boshqarish",date:"2025-05-10",number:"PQ-90001",kind:"decision",body:"1. Sinov tartibi",verified:true,notice:"",region:""}
function fixture(){
 const db=new DatabaseSync(":memory:")
 db.exec(readFileSync("database/president-water/011-monitor.sql","utf8"))
 db.exec("CREATE TABLE president_sources(url);CREATE TABLE president_documents(content,archived);CREATE TABLE president_strategies(live)")
 change(db,{operation:"settings",id:f.id,enabled:true,auto:true,minutes:30},"test")
 change(db,{operation:"resume"},"test")
 setConfig(db,f.id,{...config(db,f.id),baseline:"2025-01-01"})
 return db
}
test("Monitoring · first run, water gate, domains and unsupported URLs",()=>{
 const db=fixture()
 setConfig(db,f.id,{...config(db,f.id),baseline:""})
 assert.equal(ingest(db,f,record),"baseline")
 assert.equal(publicUpdates(db).length,0)
 assert.equal(ingest(db,f,{...record,url:record.url+"2",title:"Ta’lim va sport"}),"irrelevant")
 assert(!water("Suv xo‘jaligi xodimlariga bayram tabrigi"))
 for(const u of ["https://example.org/uz/docs/-1","http://lex.uz/uz/docs/-1","https://lex.uz/uz/docs/-1?a=1","https://lex.uz.example.org/uz/docs/-3"])assert.equal(canonical(f,u),"")
 db.close()
})
test("Monitoring · publish once, canonical, hash, number, changes and repeal notification",()=>{
 const db=fixture()
 assert.equal(ingest(db,f,record),"auto")
 assert.equal(ingest(db,f,{...record,url:record.url+"#test"}),"duplicate")
 assert.equal(ingest(db,f,{...record,url:record.url+"2"}),"duplicate")
 assert.equal(ingest(db,f,{...record,url:record.url+"3",body:"other"}),"duplicate")
 assert.equal(ingest(db,f,{...record,body:"2. Sinov"}),"changed")
 const item=publicUpdates(db)[0]
 assert(!("body" in item))
 assert.deepEqual(history(db,item.id)[0].added,["2. Sinov"])
 assert.equal(ingest(db,f,{...record,notice:"revoked"}),"notice")
 assert.equal(publicUpdates(db).length,1)
 assert.throws(()=>change(db,{operation:"approve",id:item.id,revision:3},"test"))
 change(db,{operation:"withdraw",id:item.id,revision:3},"test")
 assert.equal(publicUpdates(db).length,0)
 db.close()
})
test("Monitoring · pause, translation isolation, version restore and stale revision",()=>{
 const db=fixture()
 change(db,{operation:"stop"},"test")
 assert.equal(ingest(db,f,record),"draft")
 const id=board(db).rows[0].id
 const act=(operation,revision,data={})=>change(db,{id,operation,revision,...data},"test")
 act("save",1,{summary:"Test",en:"Editorial",ru:"",ruUrl:"",enUrl:"",links:["/analytics"],region:""})
 assert.equal(publicUpdates(db).length,0)
 assert.throws(()=>act("approve",1))
 act("approve",2)
 assert.equal(publicUpdates(db)[0].en,"Editorial")
 act("restore",3,{version:history(db,id).at(-1).id})
 assert.equal(board(db).rows[0].draft.en,"")
 assert.equal(publicUpdates(db)[0].en,"Editorial")
 act("archive",4)
 assert.equal(publicUpdates(db).length,0)
 db.close()
})
test("Monitoring · invalid or insufficient evidence cannot publish",()=>{
 for(const edit of [{verified:false},{date:""},{number:""},{date:"2025-02-30"},{title:"Suv resurslari <b>test</b>"}]){
 const db=fixture()
 assert.equal(ingest(db,f,{...record,...edit}),"draft")
 assert.equal(publicUpdates(db).length,0)
 db.close()
 }
})
test("Monitoring · competing worker, failure, backoff and restart",async()=>{
 const db=fixture()
 let n=0
 const reader=async()=>{n++;assert.equal(await run(db),false);throw Error("network")}
 await run(db,{reader});await run(db,{reader,force:true})
 assert.equal(n,1);assert.equal(config(db,f.id).failures,1)
 setConfig(db,f.id,{...config(db,f.id),last:0,retry:0,next:0})
 await run(db,{reader:async()=>({docs:[record],errors:[],total:1,matched:1})})
 assert(config(db,f.id).success)
 assert.equal(publicUpdates(db).length,1)
 db.close()
})
test("Monitoring · robots denial, XML to HTML identity, official number mismatch",async()=>{
 const db=fixture()
 await assert.rejects(collect(db,f,config(db,f.id),async()=>"User-agent: *\nDisallow: /"),/policy/)
 const [r]=listing(f,"<rss><item><title>"+record.title+"</title><link>"+record.url+"</link><description>№PQ-90001. Qabul qilingan sana 10.05.2025</description></item></rss>")
 const body='<title>PQ-90001-сон 10.05.2025. '+record.title+'</title><div id="-2" name="-2">Sinov</div>'
 assert.equal(parseArticle(f,r,body).verified,true)
 assert.equal(parseArticle(f,r,body.replace("90001","90002")).verified,false)
 assert.equal(parseArticle(f,r,body+"<p>Hujjat kuchini yo‘qotgan</p>").notice,"revoked")
 db.close()
})
