"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { canonicalEditorUrl, metricValueError, scopesForKind } from "@/lib/president-editor-fields";
import { formatDate } from "@/lib/president-water";
import { editorEntities, editorFields, editorStates, type EditorEntity, type EditorRecord, type EditorState, type EditorSummary } from "@/types/president-editor";
import { useWaterApi } from "./use-water-api";
import { ApiStatus } from "./water-collections";
import { editorEndpoint as endpoint, ReformPicker, SourceRelationships, useExistingSource, useSourceRelationships } from "./water-editor-links";
import styles from "./water-editor.module.css";

async function send<T>(body: object, login = false): Promise<T> {
  let result: Response;
  try {
    result = await fetch(`${endpoint}${login ? "?action=login" : ""}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  } catch { throw new Error("Server bilan aloqa uzildi. Qayta urinib ko‘ring."); }
  const response = await result.json().catch(() => ({}));
  if (!result.ok) throw new Error(response.error ?? "So‘rovni bajarib bo‘lmadi.");
  return response as T;
}

function errorText(error: unknown) { return error instanceof Error ? error.message : "So‘rovni bajarib bo‘lmadi."; }

function Login({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(""); setBusy(true);
    try { await send({ username: form.get("username"), password: form.get("password") }, true); onLogin(); }
    catch (error) { setError(errorText(error)); }
    finally { setBusy(false); }
  }
  return <form className={`${styles.surface} ${styles.login}`} onSubmit={login}>
    <h2>Muharrir kirishi</h2>
    <label>Foydalanuvchi nomi<input name="username" required maxLength={100} autoComplete="username" /></label>
    <label>Parol<input name="password" required type="password" autoComplete="current-password" /></label>
    <button className={styles.primary} type="submit" disabled={busy}>{busy ? "Tekshirilmoqda…" : "Kirish"}</button>
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </form>;
}

function RecordForm({ entity, initial, reload, onDirty, onBusy, openExisting }: {
  entity: EditorEntity; initial?: EditorRecord; reload: () => void; onDirty: (value: boolean) => void;
  onBusy: (value: boolean) => void; openExisting: (key: string) => void;
}) {
  const [record, setRecord] = useState(initial);
  const [key, setKey] = useState(initial?.key ?? "");
  const [data, setData] = useState(initial?.data ?? {});
  const [dirty, setDirty] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [archivePrompt, setArchivePrompt] = useState(false);
  const [pending, setPending] = useState<"save" | "verify" | "publish" | "archive" | null>(null);
  const busy = pending !== null;
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const state = record?.state;
  const status = state ? editorStates[state] : "Yangi yozuv";
  const duplicate = useExistingSource(key, entity === "source" && !record);
  const relationships = useSourceRelationships(entity === "source" ? record?.key : undefined);
  const existing = duplicate.state === "success" ? duplicate.data : null;
  const archiveBlocked = entity === "source" && record?.live && (relationships.state !== "success" || relationships.data.hasActive);
  const numberError = entity === "metric" ? metricValueError(data.value ?? "", data.unit ?? "", data.share ?? "") : null;
  const isYear = data.scope === "Yillik natija" || data.scope === "Yillik reja";
  const oneYear = isYear || data.scope === "Jami qamrov";
  const keyError = entity === "source" && key && !canonicalEditorUrl(key) ? "To‘liq HTTPS havolasini kiriting." : null;

  function markChanged() { setDirty(true); onDirty(true); setConfirmed(false); setArchivePrompt(false); setNotice(""); }
  function update(field: string, value: string) {
    const next = { ...data, [field]: value };
    if (field === "kind" && entity === "metric") { next.scope = ""; next.periodStart = ""; next.periodEnd = ""; }
    if (field === "scope") {
      next.periodStart = ""; next.periodEnd = "";
      if (value === "Yillik natija" || value === "Yillik reja" || value === "Jami qamrov") next.yearTo = next.yearFrom ?? "";
      if (value !== "Yillik natija") next.series = "";
    }
    if (field === "yearFrom" && oneYear) next.yearTo = value;
    setData(next); markChanged();
  }

  async function apply(action: "save" | "verify" | "publish" | "archive") {
    if (action === "save") {
      const invalidUrl = editorFields[entity].find((field) => field.input === "url" && data[field.key] && !canonicalEditorUrl(data[field.key]));
      const issue = keyError || numberError || (invalidUrl ? `${invalidUrl.label} uchun to‘liq HTTPS havolasini kiriting.` : null) ||
        (entity === "document" && !key ? "Hujjatni bog‘lash uchun voqeani tanlang." : null);
      if (issue) { setError(issue); return; }
    }
    setPending(action); onBusy(true); setNotice(""); setError("");
    try {
      const result = await send<EditorRecord>({ action, entity, key, data, revision: record?.revision ?? 0, create: !record });
      setRecord(result); setKey(result.key); setData(result.data); setDirty(false); onDirty(false); setConfirmed(false); setArchivePrompt(false);
      setNotice({ save: "Qoralama saqlandi.", verify: "Tekshiruv qayd etildi.", publish: "Yozuv nashr qilindi.", archive: "Yozuv arxivlandi." }[action]);
      reload();
    } catch (error) { setError(errorText(error)); }
    finally { setPending(null); onBusy(false); }
  }

  return <form className={`${styles.surface} ${styles.form}`} aria-busy={busy} onSubmit={(event) => { event.preventDefault(); void apply("save"); }}>
    <div className={styles.formHeading}><h2>{record ? record.title : `Yangi ${editorEntities[entity].toLocaleLowerCase("uz")}`}</h2><span>{status}</span></div>
    {record?.live && state !== "published" && <p className={styles.help}>Ommaviy sahifada avvalgi nashr ko‘rinadi.</p>}
    {dirty && <p className={styles.unsaved} role="status">Saqlanmagan o‘zgarishlar bor.</p>}
    <fieldset disabled={busy} className={styles.fields}>
      {entity === "document" ? <ReformPicker label="Hujjat bog‘langan voqea" value={key} readOnly={!!record} onSelect={(item) => { setKey(item?.id ?? ""); markChanged(); }} /> :
      <label className={styles.wide}>{entity === "source" ? "Manbaning HTTPS URLi" : "Yozuv identifikatori"}
        <input value={key} required readOnly={!!record} aria-invalid={!!keyError} onChange={(event) => { setKey(event.target.value); markChanged(); }}
          type={entity === "source" ? "url" : "text"} maxLength={entity === "source" ? 1000 : 100} />
        {keyError && <small className={styles.fieldError}>{keyError}</small>}
      </label>}
      {existing && <div className={`${styles.archivePrompt} ${styles.wide}`}>
        <p>Bu URL uchun yozuv mavjud · {existing.title} ({editorStates[existing.state]}).</p>
        <button type="button" onClick={() => openExisting(existing.key)}>Mavjud manbani ochish</button>
      </div>}
      {editorFields[entity].map((field) => {
        const value = data[field.key] ?? "";
        if (field.input === "reform") return <ReformPicker key={field.key} label={field.label} value={value} optional={field.optional} onSelect={(item) => {
          setData({ ...data, [field.key]: item?.id ?? "", region: item?.region ?? data.region ?? "" }); markChanged();
        }} />;
        if (entity === "metric" && ((field.key === "yearTo" && oneYear) ||
          (field.key === "periodStart" && data.scope !== "Qisman davr") ||
          (field.key === "periodEnd" && data.scope !== "Qisman davr" && data.scope !== "Jami qamrov") ||
          (field.key === "series" && data.scope !== "Yillik natija"))) return null;
        const validScopes = scopesForKind(data.kind ?? "result");
        const available = field.key === "scope" ? field.options?.filter(([key]) => key === value || validScopes.includes(key)) : field.options;
        const urlError = field.input === "url" && value && !canonicalEditorUrl(value);
        if (field.input === "topics") return <fieldset key={field.key} className={`${styles.wide} ${styles.topics}`}>
          <legend>{field.label}</legend>{field.options?.map(([option, label]) => {
            const items = value.split(",").filter(Boolean);
            return <label key={option}><input type="checkbox" checked={items.includes(option)} onChange={(event) => update(field.key,
              (event.target.checked ? [...items, option] : items.filter((item) => item !== option)).join(","))} /> {label}</label>;
          })}
        </fieldset>;
        return <label key={field.key} className={field.input === "area" ? styles.wide : undefined}>
          {field.key === "yearFrom" && oneYear ? "Hisobot yili" : field.label}{field.optional && !["periodStart", "periodEnd"].includes(field.key) && <small> (ixtiyoriy)</small>}
          {available ? <select value={value} onChange={(event) => update(field.key, event.target.value)}>
            <option value="">Tanlang</option>{available.map(([option, label]) => <option key={option} value={option}>{label}</option>)}
          </select> : field.input === "area" ? <textarea rows={3} value={value} maxLength={4000} onChange={(event) => update(field.key, event.target.value)} /> :
            <input value={value} type={field.input === "decimal" ? "text" : field.input ?? "text"} inputMode={field.input === "decimal" ? "decimal" : undefined}
              step={field.input === "number" ? 1 : undefined} aria-invalid={!!urlError}
              maxLength={4000} onChange={(event) => update(field.key, event.target.value)} />}
          {field.help && <small>{field.help}</small>}
          {urlError && <small className={styles.fieldError}>To‘liq HTTPS havolasini kiriting.</small>}
        </label>;
      })}
    </fieldset>
    {numberError && <p role="alert" className={styles.error}>{numberError}</p>}
    {entity === "source" && record && <SourceRelationships result={relationships} warnOnArchive={record.live} />}
    {state === "draft" && !dirty && <label className={styles.confirm}>
      <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
      Mazmunni birlamchi manba bilan solishtirdim va tekshirish sanasini kiritdim.
    </label>}
    <div className={styles.actions}>
      <button className={styles.primary} type="submit" disabled={busy || !!existing || (!!record && !dirty)}>{pending === "save" ? "Saqlanmoqda…" : "Qoralamani saqlash"}</button>
      {state === "draft" && <button type="button" disabled={busy || dirty || !confirmed} onClick={() => apply("verify")}>Tekshiruvni qayd etish</button>}
      {state === "reviewed" && <button type="button" disabled={busy || dirty} onClick={() => apply("publish")}>Nashr qilish</button>}
      {record?.archivable && <button type="button" disabled={busy || dirty || archiveBlocked} onClick={() => setArchivePrompt(true)}>Arxivlash</button>}
    </div>
    {archivePrompt && <div className={styles.archivePrompt}>
      <p>{record?.live
        ? `Nashrdagi nusxa ommaviy ro‘yxatdan olinadi${entity === "reform" ? ", unga bog‘langan hujjat va ko‘rsatkich ham yashiriladi" : ""}. Yozuv arxivda saqlanadi.`
        : "Saqlangan yozuv arxivga o‘tkaziladi. Ommaviy sahifadagi ma’lumotlar o‘zgarmaydi."}</p>
      <div className={styles.actions}><button type="button" disabled={busy || dirty || archiveBlocked} onClick={() => apply("archive")}>Arxivlashni tasdiqlash</button>
        <button type="button" onClick={() => setArchivePrompt(false)}>Bekor qilish</button></div>
    </div>}
    {notice && <p role="status" className={styles.notice}>{notice}</p>}
    {pending && pending !== "save" && <p role="status">So‘rov bajarilmoqda…</p>}
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </form>;
}

const listGroups: { label: string; states: EditorState[] }[] = [
  { label: "Qoralamalar va tekshirilganlar", states: ["draft", "reviewed"] },
  { label: "Nashrdagi yozuvlar", states: ["published"] },
  { label: "Arxiv", states: ["archived"] },
];

function canLeave(unsaved: boolean) {
  return !unsaved || window.confirm("Saqlanmagan o‘zgarishlar bor. Ularni saqlamasdan davom etasizmi?");
}

function Workspace({ signedOut, dirty, setDirty }: { signedOut: () => void; dirty: boolean; setDirty: (value: boolean) => void }) {
  const [entity, setEntity] = useState<EditorEntity>("reform");
  const [selected, setSelected] = useState("");
  const [draftSequence, nextDraft] = useState(0);
  const [logoutError, setLogoutError] = useState("");
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [year, setYear] = useState("");
  const [busy, setBusy] = useState(false);
  const formPanel = useRef<HTMLDivElement>(null);
  const list = useWaterApi<EditorSummary[]>(`${endpoint}?${new URLSearchParams({ entity, q: query, state, year: /^\d{4}$/.test(year) ? year : "" })}`, query ? 160 : 0);
  const detail = useWaterApi<EditorRecord>(selected ? `${endpoint}?${new URLSearchParams({ entity, key: selected })}` : null);

  function moveToForm() {
    if (window.matchMedia("(max-width: 45rem)").matches) requestAnimationFrame(() => formPanel.current?.scrollIntoView({ block: "start" }));
  }
  function openRecord(key: string) {
    if (key === selected || busy || !canLeave(dirty)) return;
    setDirty(false); setSelected(key); moveToForm();
  }
  function startNew() {
    if (busy || !canLeave(dirty)) return;
    setDirty(false); setSelected(""); nextDraft((value) => value + 1); moveToForm();
  }
  const formProps = { entity, reload: list.retry, onDirty: setDirty, onBusy: setBusy, openExisting: openRecord };
  return <>
    <div className={styles.toolbar}>
      <div className={styles.tabs} aria-label="Kontent turlari" role="group">
        {Object.entries(editorEntities).map(([value, label]) => <button key={value} type="button" disabled={busy} aria-pressed={value === entity}
          onClick={() => {
            if (value === entity || !canLeave(dirty)) return;
            setDirty(false); setEntity(value as EditorEntity); setSelected(""); setQuery(""); setState(""); setYear("");
          }}>{label}</button>)}
      </div>
      <button type="button" disabled={busy} onClick={async () => {
        if (!canLeave(dirty)) return;
        setBusy(true); setLogoutError("");
        try { await send({ action: "logout" }); setDirty(false); signedOut(); }
        catch (error) { setLogoutError(errorText(error)); }
        finally { setBusy(false); }
      }}>Chiqish</button>
    </div>
    {logoutError && <p role="alert" className={styles.error}>{logoutError}</p>}
    <div className={styles.workspace}>
      <aside className={styles.surface} aria-label="Kontent ro‘yxati">
        <button className={styles.primary} type="button" disabled={busy} onClick={startNew}>Yangi yozuv</button>
        <div className={styles.listFilters} role="search" aria-label="Muharrir yozuvlari qidiruvi">
          <label>{entity === "source" ? "Sarlavha, tashkilot yoki yil" : "Yozuvlarni qidirish"}
            <input type="search" value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label>Nashr holati<select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="">Barcha holatlar</option>{Object.entries(editorStates).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
          {entity === "source" && <label>E’lon yili<input type="text" inputMode="numeric" value={year} maxLength={4}
            onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))} /></label>}
        </div>
        <ApiStatus result={list} loading="Yozuvlar yuklanmoqda…" />
        {list.state === "success" && <>
          <p role="status" className={styles.help}>{list.data.length ? `${list.data.length} ta yozuv` : "Mos yozuv topilmadi."}</p>
          <div className={styles.recordGroups}>{listGroups.map((group) => {
            const records = list.data.filter((record) => group.states.includes(record.state));
            return records.length > 0 && <section key={group.label}>
              <h3>{group.label}</h3>
              <ul className={styles.records}>{records.map((record) => <li key={record.key}>
                <button type="button" disabled={busy} aria-pressed={record.key === selected} onClick={() => openRecord(record.key)}>
                  <strong>{record.title}</strong>
                  <small>{editorStates[record.state]}{record.live && record.state !== "published" && " · Ommaviy nusxa bor"}</small>
                  {(record.date || record.context) && <small>{[record.context, record.date && formatDate(record.date)].filter(Boolean).join(" · ")}</small>}
                </button>
              </li>)}</ul>
            </section>;
          })}</div>
        </>}
      </aside>
      <div ref={formPanel} className={styles.formPanel}>
        {selected ? <>
          <ApiStatus result={detail} loading="Yozuv ochilmoqda…" />
          {detail.state === "success" && <>
            <button className={styles.refreshRecord} type="button" disabled={busy} onClick={() => {
              if (canLeave(dirty)) { setDirty(false); detail.retry(); }
            }}>Yozuvni qayta yuklash</button>
            <RecordForm key={`${entity}:${selected}:${detail.data.revision}`} {...formProps} initial={detail.data} />
          </>}
        </> : <RecordForm key={`${entity}:new:${draftSequence}`} {...formProps} />}
      </div>
    </div>
  </>;
}

export function WaterEditor({ enabled, authenticated, unavailable }: { enabled: boolean; authenticated: boolean; unavailable: boolean }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ""; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return <div className={styles.page}>
    <header><Link href="/uz/water-reforms" onNavigate={(event) => { if (!canLeave(dirty)) event.preventDefault(); }}>Suv islohotlari sahifasiga</Link><h1>Kontent boshqaruvi</h1><p>Qoralamalar, manbalarni tekshirish va nashr.</p></header>
    <div className={styles.body}>
      {unavailable ? <div className={styles.surface} role="alert">Muharrir sessiyasini tekshirib bo‘lmadi. <button type="button" onClick={() => router.refresh()}>Qayta urinish</button></div> :
        authenticated ? <Workspace signedOut={() => router.refresh()} dirty={dirty} setDirty={setDirty} /> : enabled ?
        <Login onLogin={() => router.refresh()} /> : <div className={styles.surface} role="status">Muharrir kirishi serverda hali sozlanmagan.</div>}
    </div>
  </div>;
}
