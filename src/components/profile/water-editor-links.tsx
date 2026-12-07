"use client";

import { useState } from "react";
import { canonicalEditorUrl } from "@/lib/president-editor-fields";
import { formatDate } from "@/lib/president-water";
import { editorEntities, editorStates, type EditorSummary, type ReformChoice, type SourceDependencies } from "@/types/president-editor";
import { useWaterApi } from "./use-water-api";
import { ApiStatus } from "./water-collections";
import styles from "./water-editor.module.css";

export const editorEndpoint = "/api/president-water/editor";

function choiceContext(item: ReformChoice) {
  return [item.date && formatDate(item.date), item.number, editorStates[item.state]].filter(Boolean).join(" · ");
}

function optionsUrl(params: Record<string, string>) { return `${editorEndpoint}?${new URLSearchParams(params)}`; }

export function ReformPicker({ label, value, onSelect, optional, readOnly }: {
  label: string; value: string; onSelect: (item: ReformChoice | null) => void; optional?: boolean; readOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const choices = useWaterApi<ReformChoice[]>(open ? optionsUrl({ lookup: "reforms", q: query }) : null, 160);
  const selected = useWaterApi<ReformChoice[]>(value ? optionsUrl({ lookup: "reforms", key: value }) : null);
  const current = selected.state === "success" ? selected.data[0] : undefined;

  return <fieldset className={`${styles.wide} ${styles.picker}`}>
    <legend>{label}{optional && " (ixtiyoriy)"}</legend>
    {value && <div className={styles.selectedChoice}>
      {current ? <><strong>{current.title}</strong><small>{choiceContext(current)}</small></> :
        selected.state === "success" ? <p role="status">Bog‘langan voqea topilmadi.</p> : <ApiStatus result={selected} loading="Bog‘langan voqea yuklanmoqda…" />}
      {optional && !readOnly && <button type="button" onClick={() => onSelect(null)}>Bog‘lanishni olib tashlash</button>}
    </div>}
    {!readOnly && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Qidiruvni yopish" : value ? "Boshqa voqeani tanlash" : "Voqeani tanlash"}</button>}
    {open && <div className={styles.pickerSearch}>
      <label>Voqea nomi, sanasi yoki hujjat raqami
        <input type="search" value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <ApiStatus result={choices} loading="Voqealar qidirilmoqda…" />
      {choices.state === "success" && (choices.data.length ? <ul className={styles.records}>
        {choices.data.map((item) => <li key={item.id}><button type="button" onClick={() => { onSelect(item); setOpen(false); setQuery(""); }}>
          <strong>{item.title}</strong><small>{choiceContext(item)}</small>
        </button></li>)}
      </ul> : <p role="status">Mos voqea topilmadi.</p>)}
    </div>}
  </fieldset>;
}

export function useExistingSource(value: string, enabled: boolean) {
  const url = canonicalEditorUrl(value);
  return useWaterApi<Pick<EditorSummary, "key" | "title" | "state"> | null>(url && enabled ? optionsUrl({ lookup: "source", key: url }) : null, 150);
}

export function SourceRelationships({ result, warnOnArchive }: { result: ReturnType<typeof useSourceRelationships>; warnOnArchive: boolean }) {
  return <section aria-label="Manbaga bog‘langan yozuvlar" className={styles.relationships}>
    <h3>Bog‘langan yozuvlar</h3>
    <ApiStatus result={result} loading="Bog‘lanishlar yuklanmoqda…" />
    {result.state === "success" && <>
      {warnOnArchive && result.data.hasActive && <p className={styles.archivePrompt}>Manba nashrdagi yozuvga bog‘langan. Arxivlashdan oldin bog‘lanishni o‘zgartiring.</p>}
      {result.data.profile && <p>Prezident tarjimayi holi · Nashrda</p>}
      {result.data.items.length ? <ul>{result.data.items.map((item) => <li key={`${item.entity}:${item.key}`}>
        <span>{editorEntities[item.entity]} · {item.title}</span><small>{item.live ? editorStates.published : "Nashrdan tashqarida"}</small>
      </li>)}</ul> : !result.data.profile && <p>Bog‘langan yozuvlar yo‘q.</p>}
    </>}
  </section>;
}

export function useSourceRelationships(key: string | undefined) {
  return useWaterApi<SourceDependencies>(key ? optionsUrl({ entity: "source", key, view: "links" }) : null);
}
