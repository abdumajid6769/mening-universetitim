"use client"
import {useState} from "react"
import {useLocale} from "next-intl"
import type {Story,history} from "@/lib/monitor"
import {watchText} from "@/lib/monitor-text"
import {regions,type Language} from "@/lib/atlas-model"
import {editorEndpoint} from "./water-editor-links"
import {useWaterApi} from "./use-water-api"
import "./updates.css"
type Item={id:string,revision:number,state:string,source:string,online:number,draft:Story}
type Source={id:string,name:string,minutes:number,enabled:boolean,auto:boolean,success:string,next:number,requested:boolean,error:string}
type Board={rows:Item[],sources:Source[],paused:boolean,logs:{id:number,at:string,source:string,action:string,detail:string}[]}
export function MonitorEditor({send,changed}:{send:(x:object)=>Promise<unknown>,changed:(v:boolean)=>void}){
 const l=useLocale() as Language,t=watchText(l)
 const endpoint=editorEndpoint+"?lookup=monitor"
 const result=useWaterApi<Board>(endpoint)
 const [id,select]=useState(""),[filter,setFilter]=useState(""),[busy,setBusy]=useState(false),[error,fail]=useState(false)
 const versions=useWaterApi<ReturnType<typeof history>>(id?endpoint+"&item="+encodeURIComponent(id):null)
 if(result.state!=="success")return <p role="status">{result.state==="error"?t.error:"…"}</p>
 const {sources,rows,logs,paused}=result.data
 const row=rows.find(r=>r.id===id),d=row?.draft
 const stamp=(v:string|number)=>v?new Date(v).toLocaleString(l,{timeZone:"Asia/Tashkent"}):"—"
 async function act(operation:string,key=id,data:object={}){
 setBusy(true);fail(false)
 try{
 await send({action:"monitor",operation,id:key,revision:row?.revision,...data})
 changed(false);result.retry();versions.retry()
 }catch{fail(true)}finally{setBusy(false)}
 }
 return <section className="watch" data-monitor>
 <h2>{t.monitor}</h2>
 <div className="actions"><button disabled={busy} className={paused?"":"stop"} onClick={()=>act(paused?"resume":"stop")}>{paused?t.resume:t.stop}</button>
 {paused&&<b>{t.paused}</b>}<button onClick={()=>result.retry()}>{t.refresh}</button></div>
 <p>{t.worker}</p>
 {error&&<p role="alert">{t.error}</p>}
 <p>{t.alert} · {rows.filter(r=>["draft","changed","notice"].includes(r.state)).length} · {t.online} · {rows.filter(r=>r.online).length}</p>
 <div className="watch-grid">{sources.map(s=><article key={s.id}><h3>{s.name}</h3>
 <small>{t.success} · {stamp(s.success)}<br/>{t.next} · {s.enabled?(s.requested?t.pending:stamp(s.next)):"—"}</small>
 {s.error&&<p>{t.error} · {s.error}</p>}
 <form onSubmit={e=>{e.preventDefault();const v=new FormData(e.currentTarget);void act("settings",s.id,{enabled:v.has("enabled"),auto:v.has("auto"),minutes:v.get("minutes")})}}>
 <label><input name="enabled" type="checkbox" defaultChecked={s.enabled}/> {t.enabled}</label>
 <label><input name="auto" type="checkbox" defaultChecked={s.auto}/> {t.auto}</label>
 <label>{t.minutes}<input name="minutes" type="number" required min={5} max={10080} defaultValue={s.minutes}/></label>
 <button disabled={busy}>{t.save}</button>
 <button type="button" disabled={busy||!s.enabled||s.requested} onClick={()=>act("check",s.id)}>{t.check}</button></form></article>)}</div>
 <h3>{t.updates} · {rows.length}</h3>
 <div className="actions"><button onClick={()=>setFilter("")}>{t.all}</button>{Array.from(new Set(rows.map(r=>r.state))).map(s=><button key={s} aria-pressed={filter===s} onClick={()=>setFilter(s)}>{t[s]} · {rows.filter(r=>r.state===s).length}</button>)}</div>
 <label>{t.updates}<select value={id} onChange={e=>select(e.target.value)}><option value="">—</option>{rows.filter(r=>!filter||r.state===filter).map(r=><option value={r.id} key={r.id}>{t[r.state]} · {r.draft.date} · {r.draft.title}</option>)}</select></label>
 {row&&d&&<article key={id+row.revision}>
 <h3>{d.title}</h3><p>{d.date} · {d.number} · {t[row.state]} · {row.online?t.online:""} · {t[d.notice]}</p>
 <a href={d.url} rel="noreferrer" target="_blank">{t.open} ↗</a>
 <p>{t.review}</p>
 <form onChange={()=>changed(true)} onSubmit={e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));void act("save",id,{...v,links:String(v.links).split(/\s+/).filter(Boolean)})}}>
 <label>{t.summary}<textarea name="summary" maxLength={750} defaultValue={d.summary}/></label>
 {(["ru","en"] as const).map(lang=><div key={lang}><label>{lang.toUpperCase()} · {t.independent}<textarea name={lang} maxLength={750} defaultValue={d[lang]}/></label>
 <label>{lang.toUpperCase()} · {t.official} URL<input type="url" name={lang+"Url"} defaultValue={lang==="ru"?d.ruUrl:d.enUrl}/></label></div>)}
 <label>{t.region}<select name="region" defaultValue={d.region}><option value="">—</option>{regions.map(a=><option value={a.id} key={a.id}>{a.names[l]}</option>)}</select></label>
 <label>{t.links}<textarea name="links" placeholder="/water-reforms/pq-250 /strategies /documents /timeline /regions /statistics /analytics" defaultValue={d.links.join(" ")}/></label>
 <button disabled={busy}>{t.save}</button></form>
 {["approve","reject","withdraw","archive"].map(k=><button key={k} disabled={busy||(k==="approve"&&(!d.verified||!!d.notice))} onClick={()=>act(k)}>{t[k]}</button>)}
 <h3>{t.history}</h3>
 {versions.state==="success"&&versions.data.map(v=><details key={String(v.id)}><summary>{t[String(v.action)]} · {stamp(String(v.at))}</summary>
 <p>{v.title} {t[v.notice]}</p><div className="changes">{v.removed.map((line,i)=><del key={i}>{line}</del>)}{v.added.map((line,i)=><ins key={i}>{line}</ins>)}</div>
 <button disabled={busy} onClick={()=>act("restore",id,{version:v.id})}>{t.restore}</button></details>)}
 </article>}
 <details><summary>{t.logs}</summary>{logs.map(r=><p key={r.id}>{stamp(r.at)} · {r.source} · {t[r.action]||r.action} {r.detail==="{}"?"":r.detail}</p>)}</details>
 </section>
}
