"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import {
  languages,
  language,
  newStrategy,
  newGoal,
  statuses,
  type Goal,
  type Strategy,
} from "@/lib/strategy-model";
import { regions } from "@/lib/atlas-model";
import { words } from "@/lib/strategy-text";
import type { strategyBoard } from "@/lib/strategies";
import { useWaterApi } from "./use-water-api";
import { editorEndpoint } from "./water-editor-links";
import { StrategyView } from "./strategy-view";
type Board = ReturnType<typeof strategyBoard>;
type Props = {
  send: (body: object) => Promise<unknown>;
  changed: (v: boolean) => void;
};
type Operation = "save" | "verify" | "publish" | "archive" | "restore";
export function StrategyEditor({ send, changed }: Props) {
  const l = language(useLocale()),
    t = words(l);
  const board = useWaterApi<Board>(editorEndpoint + "?lookup=strategies");
  const [key, pick] = useState(""),
    [current, set] = useState<Strategy | null>(null),
    [busy, lock] = useState(false),
    [error, fail] = useState(false),
    [preview, show] = useState(false);
  const [fresh, reset] = useState(newStrategy);
  if (board.state === "loading") return <p role="status">{t("wait")}</p>;
  if (board.state === "error")
    return <button onClick={board.retry}>{t("retry")}</button>;
  const { rows, versions, reforms, metrics } = board.data;
  const row = rows.find((r) => r.id === key),
    d = current ?? row?.data ?? fresh;
  function edit(v: Partial<Strategy>) {
    set({ ...d, ...v });
    changed(true);
    fail(false);
  }
  function goal(i: number, v: Partial<Goal>) {
    if (!("confirmed" in v || "comparable" in v))
      v = { ...v, confirmed: false, comparable: false };
    edit({ goals: d.goals.map((g, j) => (i === j ? { ...g, ...v } : g)) });
  }
  async function act(operation: Operation, version?: number) {
    lock(true);
    fail(false);
    try {
      await send({
        action: "strategy",
        id: d.id,
        operation,
        revision: row?.revision ?? 0,
        version,
        data: operation === "save" ? d : undefined,
      });
      pick(d.id);
      set(null);
      changed(false);
      board.retry();
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="strategy-edit">
      <h2>{t("name")}</h2>
      <p>{t("hint")}</p>
      <select
        aria-label={t("name")}
        disabled={!!current || busy}
        value={key}
        onChange={(e) => {
          pick(e.target.value);
          fail(false);
          show(false);
        }}
      >
        <option value="">{t("add")}</option>
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.data.number} ·{" "}
            {t(r.state as "draft" | "published" | "verified" | "archived")}
          </option>
        ))}
      </select>
      <fieldset disabled={busy}>
        <legend>{t("status")}</legend>
        {(
          [
            "id",
            "number",
            "date",
            "period",
            "revisionDate",
            "checked",
            "source",
          ] as const
        ).map((k) => (
          <label key={k}>
            {t(k)}
            <input
              name={k}
              disabled={k === "id" && !!row}
              type={
                ["checked", "date", "revisionDate"].includes(k)
                  ? "date"
                  : "text"
              }
              value={d[k]}
              onChange={(e) => edit({ [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          {t("status")}
          <select
            value={d.status}
            onChange={(e) =>
              edit({ status: e.target.value as Strategy["status"] })
            }
          >
            {statuses.map((k) => (
              <option key={k} value={k}>
                {t(k)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("metric")}
          <select
            value={d.metric}
            onChange={(e) => edit({ metric: e.target.value })}
          >
            <option value="">—</option>
            {metrics.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      </fieldset>
      <label>
        {t("links")}
        <textarea
          disabled={busy}
          value={d.links.join("\n")}
          onChange={(e) =>
            edit({ links: e.target.value ? e.target.value.split("\n") : [] })
          }
        />
      </label>
      {languages.map((lang) => (
        <fieldset disabled={busy} key={lang}>
          <legend>{lang.toUpperCase()}</legend>
          {(["title", "summary", "clause", "amendment"] as const).map((k) => (
            <label key={k}>
              {t(k)} · {lang}
              <textarea
                name={k + "-" + lang}
                value={d[k][lang]}
                onChange={(e) =>
                  edit({ [k]: { ...d[k], [lang]: e.target.value } })
                }
              />
            </label>
          ))}
          <label>
            {t("translation")}
            <select
              value={d.translation[lang]}
              onChange={(e) =>
                edit({
                  translation: { ...d.translation, [lang]: e.target.value },
                })
              }
            >
              {(["original", "independent", "official"] as const).map((k) => (
                <option key={k} value={k}>
                  {t(k)}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
      ))}
      {(["regions", "reforms"] as const).map((k) => (
        <details key={k}>
          <summary>
            {t(k)} ({d[k].length})
          </summary>
          <fieldset disabled={busy}>
            {(k === "regions" ? regions.map((r) => r.id) : reforms).map(
              (id) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={d[k].includes(id)}
                    onChange={(e) =>
                      edit({
                        [k]: e.target.checked
                          ? [...d[k], id]
                          : d[k].filter((a) => a !== id),
                      })
                    }
                  />
                  {k === "regions"
                    ? regions.find((r) => r.id === id)?.names[l]
                    : id}
                </label>
              ),
            )}
          </fieldset>
        </details>
      ))}
      {d.goals.map((g, i) => (
        <fieldset disabled={busy} key={i}>
          <legend>
            {t("label")} {i + 1}
          </legend>
          {languages.map((lang) => (
            <label key={lang}>
              {t("label")} · {lang}
              <input
                value={g.label[lang]}
                onChange={(e) =>
                  goal(i, { label: { ...g.label, [lang]: e.target.value } })
                }
              />
            </label>
          ))}
          {(["base", "target", "actual"] as const).map((k) => (
            <label key={k}>
              {t(k)}
              <input
                type="number"
                min="0"
                step="any"
                value={g[k] ?? ""}
                onChange={(e) =>
                  goal(i, {
                    [k]: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          ))}
          {(["unit", "year", "report", "evidence"] as const).map((k) => (
            <label key={k}>
              {t(k)}
              <input
                value={g[k]}
                onChange={(e) => goal(i, { [k]: e.target.value })}
              />
            </label>
          ))}
          {(["confirmed", "comparable"] as const).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={g[k]}
                onChange={(e) => goal(i, { [k]: e.target.checked })}
              />
              {t(k)}
            </label>
          ))}
          <button
            onClick={() => edit({ goals: d.goals.filter((_, j) => i !== j) })}
          >
            {t("remove")}
          </button>
        </fieldset>
      ))}
      <div className="strategy-actions">
        <button
          disabled={busy}
          onClick={() => edit({ goals: [...d.goals, newGoal()] })}
        >
          {t("addGoal")}
        </button>
        <button aria-expanded={preview} onClick={() => show(!preview)}>
          {t("preview")}
        </button>
        <button disabled={busy} onClick={() => act("save")}>
          {t("save")}
        </button>
        {current && (
          <button
            disabled={busy}
            onClick={() => {
              set(null);
              reset(newStrategy());
              changed(false);
              fail(false);
            }}
          >
            {t("cancel")}
          </button>
        )}
        {row &&
          !current &&
          (["verify", "publish", "archive"] as const).map((op) => (
            <button
              key={op}
              disabled={
                busy ||
                (op === "verify"
                  ? row.state !== "draft"
                  : op === "publish"
                    ? row.state !== "verified"
                    : row.state === "archived")
              }
              onClick={() => act(op)}
            >
              {t(op)}
            </button>
          ))}
      </div>
      {error && <p role="alert">{t("error")}</p>}
      {preview && <StrategyView d={d} l={l} />}
      {row && (
        <details>
          <summary>{t("restore")}</summary>
          {versions
            .filter((v) => v.key === key)
            .map((v) => (
              <p key={v.id}>
                <button
                  disabled={!!current || busy}
                  onClick={() => act("restore", v.id)}
                >
                  #{v.id} · {v.created.slice(0, 19)} ·{" "}
                  {t(v.reason as Operation)}
                </button>
              </p>
            ))}
        </details>
      )}
    </section>
  );
}
