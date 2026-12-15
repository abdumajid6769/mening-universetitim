"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import type { atlasAdmin } from "@/lib/atlas";
import { atlasText, atlasUnit } from "@/lib/atlas-text";
import { defaults, layers, objects, regions, stages, type Language } from "@/lib/atlas-model";
import { metricUnits } from "@/lib/president-editor-fields";
import { useWaterApi } from "./use-water-api";
import { editorEndpoint } from "./water-editor-links";
import { ApiStatus } from "./water-collections";
import s from "./water-editor.module.css";
type Board = ReturnType<typeof atlasAdmin>;
export function AtlasEditor({
  send,
  changed,
}: {
  send: (body: object) => Promise<unknown>;
  changed: (dirty: boolean) => void;
}) {
  const l = useLocale() as Language,
    t = atlasText(l);
  const response = useWaterApi<Board>(editorEndpoint + "?lookup=atlas");
  const [id, pick] = useState(""),
    [form, set] = useState(defaults),
    [dirty, mark] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  if (response.state !== "success") return <ApiStatus result={response} loading={t.loading} />;
  const { events, sources, rows } = response.data;
  const plan = response.data.plans.find((p) => p.area === form.area && p.data.url === form.source)?.data;
  const annual = Object.entries(plan || {}).filter(([key]) => /^20\d\d$/.test(key));
  const row = rows.find((r) => r.id === id);
  const options: Record<string, string[][]> = {
    area: regions.map((r) => [r.id, r.names[l]]),
    event: events.map((e) => [e.id, e.title]),
    source: sources.map((a) => [a.url, a.label + " · " + a.url]),
    unit: metricUnits.map((u) => [u, atlasUnit(u, l)]),
  };
  for (const [key, values] of Object.entries({
    layer: layers.slice(1),
    object: objects,
    stage: stages,
    mode: ["target", "result"],
  }))
    options[key] = values.map((v) => [v, t[v]]);
  function update(key: string, value: string) {
    set({
      ...form,
      [key]: value,
      ...(key === "event" ? { source: events.find((e) => e.id === value)?.source || "" } : {}),
    });
    changed(true);
    mark(true);
  }
  async function act(operation: string) {
    wait(true);
    fail("");
    try {
      const result = (await send({ action: "atlas", id, revision: row?.revision || 0, operation, data: form })) as {
        id: string;
      };
      pick(result.id);
      changed(false);
      mark(false);
      response.retry();
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className={s.surface} data-atlas-editor>
      <h2>{t.editor}</h2>
      <p>{t.guide}</p>
      <select
        aria-label={t.editor}
        disabled={busy || dirty}
        value={id}
        onChange={(e) => {
          pick(e.target.value);
          set(rows.find((r) => r.id === e.target.value)?.data || defaults);
          fail("");
        }}
      >
        <option value="">{t.add}</option>
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {t[r.state]} · {r.data.area} · {r.data.year} · {r.data[l]}
          </option>
        ))}
      </select>
      {plan && (
        <details>
          <summary>{t.reviewNote}</summary>
          <a href={plan.url}>{t.source}</a>
          <p>{annual.map(([y, v]) => y + " · " + v).join(" / ")} km</p>
          {Math.abs(annual.reduce((sum, [, v]) => sum + Number(v), 0) - Number(plan.total)) > 0.001 && (
            <strong>{t.discrepancy}</strong>
          )}
        </details>
      )}
      <fieldset disabled={busy} className={s.fields}>
        {Object.keys(defaults).map((k) => (
          <label key={k}>
            {t[k] || (k.startsWith("method_") ? t.method : t.name) + " · " + k.slice(-2).toUpperCase()}
            {options[k] ? (
              <select name={k} value={form[k]} onChange={(e) => update(k, e.target.value)}>
                <option value="">—</option>
                {options[k].map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name={k}
                type={k === "date" ? "date" : "text"}
                value={form[k]}
                maxLength={1200}
                onChange={(e) => update(k, e.target.value)}
              />
            )}
          </label>
        ))}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className={s.actions}>
        {dirty ? (
          <>
            <button disabled={busy} onClick={() => act("save")}>
              {t.save}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                mark(false);
                changed(false);
                set(row?.data || defaults);
              }}
            >
              {t.cancel}
            </button>
          </>
        ) : (
          row &&
          [row.state === "draft" ? "verify" : row.state === "reviewed" ? "publish" : "", "archive"]
            .filter((k) => k && row.state !== "archived")
            .map((k) => (
              <button key={k} disabled={busy} onClick={() => act(k)}>
                {t[k]}
              </button>
            ))
        )}
      </div>
    </section>
  );
}
