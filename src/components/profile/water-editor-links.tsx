"use client";

import { useEditorLabels } from "./use-editor-labels";
import { useState } from "react";
import { canonicalEditorUrl } from "@/lib/president-editor-fields";
import { formatDate } from "@/lib/president-water";
import {
  editorEntities,
  editorStates,
  type EditorSummary,
  type ReformChoice,
  type SourceDependencies,
} from "@/types/president-editor";
import { useWaterApi } from "./use-water-api";
import { ApiStatus } from "./water-collections";
import styles from "./water-editor.module.css";

export const editorEndpoint = "/api/president-water/editor";

function choiceContext(item: ReformChoice, labelFor: (s: string) => string) {
  return [item.date && formatDate(item.date), item.number, labelFor(editorStates[item.state])]
    .filter(Boolean)
    .join(" · ");
}

function optionsUrl(params: Record<string, string>) {
  return `${editorEndpoint}?${new URLSearchParams(params)}`;
}

export function ReformPicker({
  label,
  value,
  onSelect,
  optional,
  readOnly,
}: {
  label: string;
  value: string;
  onSelect: (item: ReformChoice | null) => void;
  optional?: boolean;
  readOnly?: boolean;
}) {
  const { editor, labelFor } = useEditorLabels();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const choices = useWaterApi<ReformChoice[]>(open ? optionsUrl({ lookup: "reforms", q: query }) : null, 160);
  const selected = useWaterApi<ReformChoice[]>(value ? optionsUrl({ lookup: "reforms", key: value }) : null);
  const current = selected.state === "success" ? selected.data[0] : undefined;

  return (
    <fieldset className={`${styles.wide} ${styles.picker}`}>
      <legend>
        {labelFor(label)}
        {optional && " " + editor._optional_}
      </legend>
      {value && (
        <div className={styles.selectedChoice}>
          {current ? (
            <>
              <strong>{current.title}</strong>
              <small>{choiceContext(current, labelFor)}</small>
            </>
          ) : selected.state === "success" ? (
            <p role="status">{editor.linked_event_not_found_}</p>
          ) : (
            <ApiStatus result={selected} loading={editor.loading_linked_event_} />
          )}
          {optional && !readOnly && (
            <button type="button" onClick={() => onSelect(null)}>
              {editor.remove_link}
            </button>
          )}
        </div>
      )}
      {!readOnly && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? editor.close_search : value ? editor.choose_another_event : editor.select_event}
        </button>
      )}
      {open && (
        <div className={styles.pickerSearch}>
          <label>
            {editor.event_title_date_or_document_number}
            <input type="search" value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <ApiStatus result={choices} loading={editor.searching_events_} />
          {choices.state === "success" &&
            (choices.data.length ? (
              <ul className={styles.records}>
                {choices.data.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item);
                        setOpen(false);
                        setQuery("");
                      }}
                    >
                      <strong>{item.title}</strong>
                      <small>{choiceContext(item, labelFor)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status">{editor.no_matching_events_}</p>
            ))}
        </div>
      )}
    </fieldset>
  );
}

export function useExistingSource(value: string, enabled: boolean) {
  const url = canonicalEditorUrl(value);
  return useWaterApi<Pick<EditorSummary, "key" | "title" | "state"> | null>(
    url && enabled ? optionsUrl({ lookup: "source", key: url }) : null,
    150,
  );
}

export function SourceRelationships({
  result,
  warnOnArchive,
}: {
  result: ReturnType<typeof useSourceRelationships>;
  warnOnArchive: boolean;
}) {
  const { editor, labelFor } = useEditorLabels();
  return (
    <section aria-label={editor.records_linked_to_this_source} className={styles.relationships}>
      <h3>{editor.related_records}</h3>
      <ApiStatus result={result} loading={editor.loading_related_records_} />
      {result.state === "success" && (
        <>
          {warnOnArchive && result.data.hasActive && (
            <p className={styles.archivePrompt}>{editor.this_source_is_linked_to_published_content_chang}</p>
          )}
          {result.data.profile && <p>{editor.presidential_biography_published}</p>}
          {result.data.items.length ? (
            <ul>
              {result.data.items.map((item) => (
                <li key={`${item.entity}:${item.key}`}>
                  <span>
                    {labelFor(editorEntities[item.entity])} · {item.title}
                  </span>
                  <small>{item.live ? labelFor(editorStates.published) : editor.unpublished}</small>
                </li>
              ))}
            </ul>
          ) : (
            !result.data.profile && <p>{editor.no_linked_records_}</p>
          )}
        </>
      )}
    </section>
  );
}

export function useSourceRelationships(key: string | undefined) {
  return useWaterApi<SourceDependencies>(key ? optionsUrl({ entity: "source", key, view: "links" }) : null);
}
