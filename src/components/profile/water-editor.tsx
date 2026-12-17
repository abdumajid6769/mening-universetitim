"use client";

import {words} from "@/lib/strategy-text"
import {useLocale} from "next-intl"
import {MonitorEditor} from "./monitor-editor"
import {watchText} from "@/lib/monitor-text"
import {StrategyEditor} from "./strategy-editor"
import {AtlasEditor} from "./atlas-editor"
import { QualityPanel } from "./quality-panel";
import { CmsPanel, menu, Preview, type Board } from "./cms-panel";
import { useEditorLabels } from "./use-editor-labels";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { canonicalEditorUrl, metricValueError, scopesForKind } from "@/lib/president-editor-fields";
import { formatDate } from "@/lib/president-water";
import {
  editorEntities,
  editorFields,
  editorStates,
  type EditorEntity,
  type EditorRecord,
  type EditorState,
  type EditorSummary,
} from "@/types/president-editor";
import { useWaterApi } from "./use-water-api";
import { ApiStatus } from "./water-collections";
import {
  editorEndpoint as endpoint,
  ReformPicker,
  SourceRelationships,
  useExistingSource,
  useSourceRelationships,
} from "./water-editor-links";
import styles from "./water-editor.module.css";

async function send<T>(body: object, login = false): Promise<T> {
  let result: Response;
  try {
    result = await fetch(
      `${endpoint}${login ? "?action=login" : "action" in body && body.action === "media" ? "?action=media" : ""}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
  } catch {
    throw new Error("Server bilan aloqa uzildi. Qayta urinib ko‘ring.");
  }
  if(!login && result.status===401)window.dispatchEvent(new Event("editor-expired"))
  const response = await result.json().catch(() => ({}));
  if (!result.ok) throw Object.assign(new Error(response.error), { status: result.status });
  return response as T;
}

function Login({ onLogin }: { onLogin: () => void }) {
  const { editor, errorText } = useEditorLabels();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      await send({ username: form.get("username"), password: form.get("password") }, true);
      onLogin();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className={`${styles.surface} ${styles.login}`} onSubmit={login}>
      <h2>{editor.editor_sign_in}</h2>
      <label>
        {editor.username}
        <input name="username" required maxLength={100} autoComplete="username" />
      </label>
      <label>
        {editor.password}
        <input name="password" required type="password" autoComplete="current-password" />
      </label>
      <button className={styles.primary} type="submit" disabled={busy}>
        {busy ? editor.checking_ : editor.sign_in}
      </button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </form>
  );
}

function RecordForm({
  entity,
  initial,
  reload,
  onDirty,
  onBusy,
  openExisting,
}: {
  entity: EditorEntity;
  initial?: EditorRecord;
  reload: () => void;
  onDirty: (value: boolean) => void;
  onBusy: (value: boolean) => void;
  openExisting: (key: string) => void;
}) {
  const { editor, errorText, labelFor } = useEditorLabels();
  const [reason, note] = useState("");
  const library = useWaterApi<Board>(entity === "reform" ? endpoint + "?lookup=dashboard" : null);
  const [record, setRecord] = useState(initial);
  const [key, setKey] = useState(initial?.key ?? "");
  const [data, setData] = useState(initial?.data ?? {});
  const [dirty, setDirty] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [archivePrompt, setArchivePrompt] = useState(false);
  const [pending, setPending] = useState<"save" | "verify" | "publish" | "archive" | "restore" | "unpublish" | null>(
    null,
  );
  const busy = pending !== null;
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const state = record?.state;
  const status = state ? labelFor(editorStates[state]) : editor.new_record;
  const duplicate = useExistingSource(key, entity === "source" && !record);
  const relationships = useSourceRelationships(entity === "source" ? record?.key : undefined);
  const existing = duplicate.state === "success" ? duplicate.data : null;
  const archiveBlocked =
    entity === "source" && record?.live && (relationships.state !== "success" || relationships.data.hasActive);
  const invalidMetric =
    entity === "metric" ? metricValueError(data.value ?? "", data.unit ?? "", data.share ?? "") : null;
  const numberError = invalidMetric ? errorText(Object.assign(new Error(invalidMetric), { status: 400 })) : null;
  const isYear = data.scope === "Yillik natija" || data.scope === "Yillik reja";
  const oneYear = isYear || data.scope === "Jami qamrov";
  const keyError = entity === "source" && key && !canonicalEditorUrl(key) ? editor.enter_a_full_https_url_ : null;

  function markChanged() {
    setDirty(true);
    onDirty(true);
    setConfirmed(false);
    setArchivePrompt(false);
    setNotice("");
  }
  function update(field: string, value: string) {
    const next = { ...data, [field]: value };
    if (field === "kind" && entity === "metric") {
      next.scope = "";
      next.periodStart = "";
      next.periodEnd = "";
    }
    if (field === "scope") {
      next.periodStart = "";
      next.periodEnd = "";
      if (value === "Yillik natija" || value === "Yillik reja" || value === "Jami qamrov")
        next.yearTo = next.yearFrom ?? "";
      if (value !== "Yillik natija") next.series = "";
    }
    if (field === "yearFrom" && oneYear) next.yearTo = value;
    setData(next);
    markChanged();
  }

  async function apply(action: "save" | "verify" | "publish" | "archive" | "restore" | "unpublish") {
    if (action === "save") {
      const invalidUrl = editorFields[entity].find(
        (field) => field.input === "url" && data[field.key] && !canonicalEditorUrl(data[field.key]),
      );
      const issue =
        keyError ||
        numberError ||
        (invalidUrl ? labelFor(invalidUrl.label) + " · " + editor.enter_a_full_https_url_ : null) ||
        (entity === "document" && !key ? editor.select_an_event_to_link_the_document_ : null);
      if (issue) {
        setError(issue);
        return;
      }
    }
    setPending(action);
    onBusy(true);
    setNotice("");
    setError("");
    try {
      const result = await send<EditorRecord>({
        action,
        entity,
        key,
        data,
        revision: record?.revision ?? 0,
        create: !record,
        reason,
      });
      setRecord(result);
      setKey(result.key);
      setData(result.data);
      setDirty(false);
      onDirty(false);
      setConfirmed(false);
      setArchivePrompt(false);
      setNotice(
        {
          save: editor.draft_saved_,
          verify: editor.review_recorded_,
          publish: editor.record_published_,
          archive: editor.record_archived_,
          restore: labelFor("Qoralamaga tiklandi"),
          unpublish: labelFor("Nashrdan olindi"),
        }[action],
      );
      reload();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setPending(null);
      onBusy(false);
    }
  }

  return (
    <form
      className={`${styles.surface} ${styles.form}`}
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault();
        void apply("save");
      }}
    >
      <div className={styles.formHeading}>
        <h2>{record ? record.title : editor.new_record + " · " + labelFor(editorEntities[entity])}</h2>
        <span>{status}</span>
      </div>
      {entity === "reform" && record && library.state === "success" && (
        <div className={styles.notice}>
          {library.data.links
            .filter((l) => l.parent === record.key)
            .map((l) => (
              <p key={String(l.kind)}>
                {labelFor(menu[String(l.kind)])} · {String(l.key)}
              </p>
            ))}
          <small>{labelFor("Bog‘lanishni hujjat yoki ko‘rsatkich bo‘limida belgilang.")}</small>
        </div>
      )}
      {record?.live && state !== "published" && (
        <p className={styles.help}>{editor.the_previous_edition_remains_public_}</p>
      )}
      {dirty && (
        <p className={styles.unsaved} role="status">
          {editor.you_have_unsaved_changes_}
        </p>
      )}
      <fieldset disabled={busy} className={styles.fields}>
        {entity === "document" ? (
          <ReformPicker
            label={editor.event_linked_to_this_document}
            value={key}
            readOnly={!!record}
            onSelect={(item) => {
              setKey(item?.id ?? "");
              markChanged();
            }}
          />
        ) : (
          <label className={styles.wide}>
            {entity === "source" ? editor.source_https_url : editor.record_id}
            <input
              value={key}
              required
              readOnly={!!record}
              aria-invalid={!!keyError}
              onChange={(event) => {
                setKey(event.target.value);
                markChanged();
              }}
              type={entity === "source" ? "url" : "text"}
              maxLength={entity === "source" ? 1000 : 100}
            />
            {keyError && <small className={styles.fieldError}>{keyError}</small>}
          </label>
        )}
        {existing && (
          <div className={`${styles.archivePrompt} ${styles.wide}`}>
            <p>
              {editor.a_record_exists_for_this_url} · {existing.title} ({labelFor(editorStates[existing.state])}).
            </p>
            <button type="button" onClick={() => openExisting(existing.key)}>
              {editor.open_existing_source}
            </button>
          </div>
        )}
        {editorFields[entity].map((field) => {
          const value = data[field.key] ?? "";
          if (field.key === "cover" || field.key === "attachments") {
            const multi = field.key === "attachments";
            return (
              <label key={field.key}>
                {labelFor(field.label)}
                <select
                  multiple={multi}
                  value={multi ? value.split(",") : value}
                  onChange={(e) => update(field.key, Array.from(e.target.selectedOptions, (o) => o.value).join(","))}
                >
                  {!multi && <option value="">{labelFor("Tanlanmagan")}</option>}
                  {library.state === "success" &&
                    library.data.media
                      .filter((f) => multi || f.mime === "image/webp")
                      .map((f) => (
                        <option key={String(f.id)} value={String(f.id)}>
                          {f.data.title}
                        </option>
                      ))}
                </select>
              </label>
            );
          }
          if (field.input === "reform")
            return (
              <ReformPicker
                key={field.key}
                label={labelFor(field.label)}
                value={value}
                optional={field.optional}
                onSelect={(item) => {
                  setData({ ...data, [field.key]: item?.id ?? "", region: item?.region ?? data.region ?? "" });
                  markChanged();
                }}
              />
            );
          if (
            entity === "metric" &&
            ((field.key === "yearTo" && oneYear) ||
              (field.key === "periodStart" && data.scope !== "Qisman davr") ||
              (field.key === "periodEnd" && data.scope !== "Qisman davr" && data.scope !== "Jami qamrov") ||
              (field.key === "series" && data.scope !== "Yillik natija"))
          )
            return null;
          const validScopes = scopesForKind(data.kind ?? "result");
          const available =
            field.key === "scope"
              ? field.options?.filter(([key]) => key === value || validScopes.includes(key))
              : field.options;
          const urlError = field.input === "url" && value && !canonicalEditorUrl(value);
          if (field.input === "topics")
            return (
              <fieldset key={field.key} className={`${styles.wide} ${styles.topics}`}>
                <legend>{labelFor(field.label)}</legend>
                {field.options?.map(([option, label]) => {
                  const items = value.split(",").filter(Boolean);
                  return (
                    <label key={option}>
                      <input
                        type="checkbox"
                        checked={items.includes(option)}
                        onChange={(event) =>
                          update(
                            field.key,
                            (event.target.checked ? [...items, option] : items.filter((item) => item !== option)).join(
                              ",",
                            ),
                          )
                        }
                      />{" "}
                      {labelFor(label)}
                    </label>
                  );
                })}
              </fieldset>
            );
          return (
            <label key={field.key} className={field.input === "area" ? styles.wide : undefined}>
              {field.key === "yearFrom" && oneYear ? editor.reporting_year : labelFor(field.label)}
              {field.optional && !["periodStart", "periodEnd"].includes(field.key) && (
                <small> {editor._optional_}</small>
              )}
              {available ? (
                <select value={value} onChange={(event) => update(field.key, event.target.value)}>
                  <option value="">{editor.select}</option>
                  {available.map(([option, label]) => (
                    <option key={option} value={option}>
                      {labelFor(label)}
                    </option>
                  ))}
                </select>
              ) : field.input === "area" ? (
                <textarea
                  rows={3}
                  value={value}
                  maxLength={4000}
                  onChange={(event) => update(field.key, event.target.value)}
                />
              ) : (
                <input
                  value={value}
                  type={field.input === "decimal" ? "text" : (field.input ?? "text")}
                  inputMode={field.input === "decimal" ? "decimal" : undefined}
                  step={field.input === "number" ? 1 : undefined}
                  aria-invalid={!!urlError}
                  maxLength={4000}
                  onChange={(event) => update(field.key, event.target.value)}
                />
              )}
              {field.help && <small>{labelFor(field.help)}</small>}
              {urlError && <small className={styles.fieldError}>{editor.enter_a_full_https_url_}</small>}
            </label>
          );
        })}
      </fieldset>
      <label>
        {labelFor("O‘zgarish sababi")}
        <input value={reason} onChange={(e) => note(e.target.value)} />
      </label>
      <Preview data={data} entity={entity} />
      {numberError && (
        <p role="alert" className={styles.error}>
          {numberError}
        </p>
      )}
      {entity === "source" && record && <SourceRelationships result={relationships} warnOnArchive={record.live} />}
      {state === "draft" && !dirty && (
        <label className={styles.confirm}>
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          {editor.i_checked_the_content_against_the_primary_source}
        </label>
      )}
      <div className={styles.actions}>
        <button className={styles.primary} type="submit" disabled={busy || !!existing || (!!record && !dirty)}>
          {pending === "save" ? editor.saving_ : editor.save_draft}
        </button>
        {state === "draft" && (
          <button type="button" disabled={busy || dirty || !confirmed} onClick={() => apply("verify")}>
            {editor.record_review}
          </button>
        )}
        {state === "reviewed" && (
          <button type="button" disabled={busy || dirty} onClick={() => apply("publish")}>
            {editor.publish}
          </button>
        )}
        {state === "archived" && (
          <button type="button" disabled={busy || dirty} onClick={() => apply("restore")}>
            {labelFor("Arxivdan tiklash")}
          </button>
        )}
        {record?.live && (
          <button
            type="button"
            disabled={busy || dirty}
            onClick={() => confirm(labelFor("Nashrdan olinsinmi?")) && apply("unpublish")}
          >
            {labelFor("Nashrdan olish")}
          </button>
        )}
        {record?.archivable && (
          <button type="button" disabled={busy || dirty || archiveBlocked} onClick={() => setArchivePrompt(true)}>
            {editor.archive}
          </button>
        )}
      </div>
      {archivePrompt && (
        <div className={styles.archivePrompt}>
          <p>
            {record?.live
              ? editor.the_record_will_be_removed_from_the_site_and_arc +
                (entity === "reform" ? " " + editor.the_linked_document_and_indicator_will_also_be_h : "")
              : editor.the_record_will_be_archived_public_content_will_}
          </p>
          <div className={styles.actions}>
            <button type="button" disabled={busy || dirty || archiveBlocked} onClick={() => apply("archive")}>
              {editor.confirm_archive}
            </button>
            <button type="button" onClick={() => setArchivePrompt(false)}>
              {editor.cancel}
            </button>
          </div>
        </div>
      )}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      {pending && pending !== "save" && <p role="status">{editor.processing_}</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </form>
  );
}

const listGroups: { label: string; states: EditorState[] }[] = [
  { label: "Qoralamalar va tekshirilganlar", states: ["draft", "reviewed"] },
  { label: "Nashrdagi yozuvlar", states: ["published"] },
  { label: "Arxiv", states: ["archived"] },
];

type TranslatedItem = ReturnType<typeof import("@/lib/water-translations").translationList>[number];
const translationStates: Record<string, string> = { ...editorStates, missing: "Tarjima yo‘q", stale: "Eskirgan" };
function TranslationPanel({
  editOriginal,
  dirty,
  setDirty,
  busy,
  setBusy,
}: {
  editOriginal: (entity: string, key: string) => void;
  dirty: boolean;
  setDirty: (v: boolean) => void;
  busy: boolean;
  setBusy: (v: boolean) => void;
}) {
  const { editor, errorText, fieldTitle, labelFor, confirmLeave } = useEditorLabels();
  const [reason, note] = useState("");
  const [locale, setLocale] = useState("ru");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [key, setKey] = useState("");
  const [data, setData] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const result = useWaterApi<TranslatedItem[]>(
    endpoint + "?lookup=translations&locale=" + (locale === "uz" ? "ru" : locale),
  );
  const records = result.state === "success" ? result.data : [];
  const id = (r: TranslatedItem) => r.entity + ":" + r.key;
  const selected = records.find((r) => id(r) === key);
  const title = (r: TranslatedItem) => r.fields.title || r.fields.label || r.fields.fullName || r.key;
  function reset() {
    if (busy || !confirmLeave(dirty)) return false;
    setKey("");
    setDirty(false);
    setData({});
    setMessage("");
    return true;
  }
  async function apply(operation: string) {
    if (!selected) return;
    setBusy(true);
    try {
      const { entity, key, revision, hash } = selected;
      await send({
        action: "translation",
        reason,
        operation,
        locale,
        entity,
        key,
        revision,
        hash,
        data: { ...selected.data, ...data },
      });
      setDirty(false);
      setData({});
      setMessage(editor.done_);
      result.retry();
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.workspace}>
      <aside className={styles.surface}>
        <div className={styles.tabs}>
          {["uz", "ru", "en"].map((l) => (
            <button
              key={l}
              disabled={busy}
              aria-pressed={l === locale}
              onClick={() => {
                if (l !== locale && reset()) {
                  setKey(key);
                  setLocale(l);
                  setFilter("");
                }
              }}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className={styles.listFilters}>
          <label>
            {editor.search}
            <input value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {locale !== "uz" && (
            <label>
              {editor.translation_status}
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">{editor.all}</option>
                {Object.entries(translationStates)
                  .filter(([k]) => k !== "archived")
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {labelFor(v)}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </div>
        <ApiStatus result={result} loading={editor.loading_translations_} />
        <div className={styles.recordGroups}>
          <ul className={styles.records}>
            {records
              .filter(
                (r) =>
                  (!filter || r.state === filter) &&
                  (title(r) + " " + r.key).toLowerCase().includes(query.toLowerCase()),
              )
              .map((r) => (
                <li key={id(r)}>
                  <button
                    disabled={busy}
                    aria-pressed={key === id(r)}
                    onClick={() => {
                      if (reset()) setKey(id(r));
                    }}
                  >
                    <strong>{title(r)}</strong>
                    <small>
                      {r.entity === "profile" ? editor.biography : labelFor(editorEntities[r.entity as EditorEntity])} ·{" "}
                      {locale === "uz" ? editor.original : labelFor(translationStates[r.state])}
                    </small>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </aside>
      <section className={styles.surface}>
        <p role="status">{message}</p>
        {!selected ? (
          <p>{editor.select_a_published_record_to_translate_}</p>
        ) : (
          <>
            <h2>{title(selected)}</h2>
            <button disabled={busy} onClick={() => editOriginal(selected.entity, selected.key)}>
              UZ · {labelFor("Asl nusxani tahrirlash")}
            </button>
            <p>
              {locale === "uz" ? editor.original : labelFor(translationStates[selected.state])}{" "}
              {locale !== "uz" && selected.live && " · " + editor.published_version_available}
            </p>
            {locale !== "uz" && (
              <label>
                {labelFor("O‘zgarish sababi")}
                <input value={reason} onChange={(e) => note(e.target.value)} />
              </label>
            )}
            {!selected.originalLive && <p>{labelFor("Asl nusxa nashrini kutmoqda")}</p>}
            <Preview
              entity={selected.entity}
              locale={locale}
              data={locale === "uz" ? selected.fields : { ...selected.data, ...data }}
            />
            {Object.entries(selected.fields).map(([field, text]) => (
              <label
                key={field}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  marginBlock: "1rem",
                  overflowWrap: "anywhere",
                }}
              >
                <strong style={{ gridColumn: "1/-1" }}>UZ · {fieldTitle(field)}</strong>
                <p>{text}</p>
                {locale !== "uz" && (
                  <textarea
                    lang={locale}
                    rows={text.length > 100 ? 5 : 2}
                    style={{ width: "100%" }}
                    maxLength={8000}
                    disabled={busy}
                    value={data[field] ?? selected.data[field] ?? ""}
                    onChange={(e) => {
                      setData({ ...selected.data, ...data, [field]: e.target.value });
                      setDirty(true);
                      setMessage("");
                    }}
                  />
                )}
              </label>
            ))}
            {locale !== "uz" && (
              <div className={styles.actions}>
                <button disabled={busy || (!dirty && selected.state !== "stale")} onClick={() => apply("save")}>
                  {editor.save_draft}
                </button>
                <button
                  disabled={busy || dirty || !selected.originalLive || selected.state !== "draft"}
                  onClick={() => apply("verify")}
                >
                  {editor.review}
                </button>
                <button
                  disabled={busy || dirty || !selected.originalLive || selected.state !== "reviewed"}
                  onClick={() => apply("publish")}
                >
                  {editor.publish}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Workspace({
  signedOut,
  dirty,
  setDirty,
}: {
  signedOut: () => void;
  dirty: boolean;
  setDirty: (value: boolean) => void;
}) {
  const { editor, errorText, labelFor, confirmLeave } = useEditorLabels();
  const [entity, setEntity] = useState<EditorEntity>("reform");
  const [selected, setSelected] = useState("");
  const [draftSequence, nextDraft] = useState(0);
  const [logoutError, setLogoutError] = useState("");
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [year, setYear] = useState("");
  const [busy, setBusy] = useState(false);
  const monitorName=watchText(useLocale()).monitor
  const strategyName=words(useLocale())("name")
  const [tab, show] = useState("home");
  const [sort, order] = useState("title");
  const translations = tab === "translations";
  const panel = !translations && !Object.hasOwn(editorEntities, tab);
  const board = useWaterApi<Board>(panel && tab !== "monitor" && tab !== "strategies" && tab !== "atlas" && tab !== "quality" ? endpoint + "?lookup=dashboard&tab=" + tab : null);
  function navigate(name: string, key = "") {
    if (busy || !confirmLeave(dirty)) return;
    list.retry();
    detail.retry();
    setDirty(false);
    show(name);
    setSelected(Object.hasOwn(editorEntities, name) ? key : "");
    setQuery("");
    setState("");
    setYear("");
    if (Object.hasOwn(editorEntities, name)) setEntity(name as EditorEntity);
  }
  const formPanel = useRef<HTMLDivElement>(null);
  const list = useWaterApi<EditorSummary[]>(
    `${endpoint}?${new URLSearchParams({ entity, q: query, state, year: /^\d{4}$/.test(year) ? year : "" })}`,
    query ? 160 : 0,
  );
  const detail = useWaterApi<EditorRecord>(
    selected ? `${endpoint}?${new URLSearchParams({ entity, key: selected })}` : null,
  );

  function moveToForm() {
    if (window.matchMedia("(max-width: 45rem)").matches)
      requestAnimationFrame(() => formPanel.current?.scrollIntoView({ block: "start" }));
  }
  function openRecord(key: string) {
    if (key === selected || busy || !confirmLeave(dirty)) return;
    setDirty(false);
    setSelected(key);
    moveToForm();
  }
  function startNew() {
    if (busy || !confirmLeave(dirty)) return;
    setDirty(false);
    setSelected("");
    nextDraft((value) => value + 1);
    moveToForm();
  }
  const formProps = { entity, reload: list.retry, onDirty: setDirty, onBusy: setBusy, openExisting: openRecord };
  return (
    <div className={styles.shell}>
      <nav className={styles.side}>
        <button type="button" disabled={busy} aria-pressed={tab==="monitor"} onClick={()=>navigate("monitor")}>{monitorName}</button>
        <button type="button" disabled={busy} aria-pressed={tab==="strategies"} onClick={()=>navigate("strategies")}>{strategyName}</button>
        {Object.entries(menu).map(([k, title]) => (
          <button type="button" disabled={busy} aria-pressed={tab === k} key={k} onClick={() => navigate(k)}>
            {labelFor(title)}
          </button>
        ))}
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (!confirmLeave(dirty)) return;
            setBusy(true);
            setLogoutError("");
            try {
              await send({ action: "logout" });
              setDirty(false);
              signedOut();
            } catch (error) {
              setLogoutError(errorText(error));
            } finally {
              setBusy(false);
            }
          }}
        >
          {editor.sign_out}
        </button>
      </nav>
      <div style={{ minWidth: 0 }}>
        {logoutError && (
          <p role="alert" className={styles.error}>
            {logoutError}
          </p>
        )}
        {tab==="monitor"?<MonitorEditor send={send} changed={setDirty}/>:tab==="strategies"?<StrategyEditor send={send} changed={setDirty}/>:tab==="atlas"?<AtlasEditor send={send} changed={setDirty}/>:tab === "quality" ? (
          <QualityPanel send={send} changed={setDirty} />
        ) : panel ? (
          board.state === "success" ? (
            <CmsPanel
              board={board.data}
              key={tab}
              tab={tab}
              open={navigate}
              send={send}
              refresh={board.retry}
              changed={setDirty}
            />
          ) : (
            <ApiStatus result={board} loading={labelFor("Yuklanmoqda…")} />
          )
        ) : translations ? (
          <TranslationPanel editOriginal={navigate} {...{ dirty, setDirty, busy, setBusy }} />
        ) : (
          <div className={styles.workspace}>
            <aside className={styles.surface} aria-label={editor.content_list}>
              <button className={styles.primary} type="button" disabled={busy} onClick={startNew}>
                {editor.new_record}
              </button>
              <div className={styles.listFilters} role="search" aria-label={editor.search_editor_records}>
                <label>
                  {entity === "source" ? editor.title_organisation_or_year : editor.search_records}
                  <input
                    type="search"
                    value={query}
                    maxLength={120}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <label>
                  {editor.publication_status}
                  <select value={state} onChange={(event) => setState(event.target.value)}>
                    <option value="">{editor.all_statuses}</option>
                    {Object.entries(editorStates).map(([value, label]) => (
                      <option value={value} key={value}>
                        {labelFor(label)}
                      </option>
                    ))}
                  </select>
                </label>
                {entity === "source" && (
                  <label>
                    {editor.publication_year}
                    <input
                      type="text"
                      inputMode="numeric"
                      value={year}
                      maxLength={4}
                      onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))}
                    />
                  </label>
                )}
              </div>
              <ApiStatus result={list} loading={editor.loading_records_} />
              {list.state === "success" && (
                <>
                  <p role="status" className={styles.help}>
                    {list.data.length
                      ? editor.records_count.replace("{n}", String(list.data.length))
                      : editor.no_matching_record_}
                  </p>
                  <select aria-label={labelFor("Saralash")} value={sort} onChange={(e) => order(e.target.value)}>
                    <option value="title">A → Z</option>
                    <option value="date">{labelFor("Yangi sana")}</option>
                    <option value="old">{labelFor("Eski sana")}</option>
                  </select>
                  <div className={styles.recordGroups}>
                    {listGroups.map((group) => {
                      const records = list.data
                        .filter((record) => group.states.includes(record.state))
                        .sort((a, b) =>
                          sort === "title"
                            ? a.title.localeCompare(b.title)
                            : (sort === "date" ? -1 : 1) * (a.date || "").localeCompare(b.date || ""),
                        );
                      return (
                        records.length > 0 && (
                          <section key={labelFor(group.label)}>
                            <h3>{labelFor(group.label)}</h3>
                            <ul className={styles.records}>
                              {records.map((record) => (
                                <li key={record.key}>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    aria-pressed={record.key === selected}
                                    onClick={() => openRecord(record.key)}
                                  >
                                    <strong>{record.title}</strong>
                                    <small>
                                      {labelFor(editorStates[record.state])}
                                      {record.live &&
                                        record.state !== "published" &&
                                        " · " + editor.public_version_available}
                                    </small>
                                    {(record.date || record.context) && (
                                      <small>
                                        {[record.context, record.date && formatDate(record.date)]
                                          .filter(Boolean)
                                          .join(" · ")}
                                      </small>
                                    )}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </section>
                        )
                      );
                    })}
                  </div>
                </>
              )}
            </aside>
            <div ref={formPanel} className={styles.formPanel}>
              {selected ? (
                <>
                  <ApiStatus result={detail} loading={editor.opening_record_} />
                  {detail.state === "success" && (
                    <>
                      <button
                        className={styles.refreshRecord}
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (confirmLeave(dirty)) {
                            setDirty(false);
                            detail.retry();
                          }
                        }}
                      >
                        {editor.reload_record}
                      </button>
                      <RecordForm
                        key={`${entity}:${selected}:${detail.data.revision}`}
                        {...formProps}
                        initial={detail.data}
                      />
                    </>
                  )}
                </>
              ) : (
                <RecordForm key={`${entity}:new:${draftSequence}`} {...formProps} />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function WaterEditor({
  enabled,
  authenticated,
  unavailable,
}: {
  enabled: boolean;
  authenticated: boolean;
  unavailable: boolean;
}) {
  const { editor, language, confirmLeave } = useEditorLabels();
  const router = useRouter();
  useEffect(()=>{const refresh=()=>router.refresh();window.addEventListener("editor-expired",refresh);return ()=>window.removeEventListener("editor-expired",refresh)},[router])
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <div className={styles.page}>
      <header>
        <Link
          href={`/${language}/water-reforms`}
          onNavigate={(event) => {
            if (!confirmLeave(dirty)) event.preventDefault();
          }}
        >
          {editor.back_to_water_reforms}
        </Link>
        <h1>{editor.content_management}</h1>
        <p>{editor.drafts_source_verification_and_publication_}</p>
      </header>
      <div className={styles.body}>
        {unavailable ? (
          <div className={styles.surface} role="alert">
            {editor.could_not_verify_the_editor_session_}{" "}
            <button type="button" onClick={() => router.refresh()}>
              {editor.try_again}
            </button>
          </div>
        ) : authenticated ? (
          <Workspace signedOut={() => router.refresh()} dirty={dirty} setDirty={setDirty} />
        ) : enabled ? (
          <Login onLogin={() => router.refresh()} />
        ) : (
          <div className={styles.surface} role="status">
            {editor.editor_access_is_not_configured_on_this_server_}
          </div>
        )}
      </div>
    </div>
  );
}
