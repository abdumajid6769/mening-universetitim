"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import type { qualityBoard } from "@/lib/quality";
import { useCmsText } from "./cms-text";
import { useWaterApi } from "./use-water-api";
import { editorEndpoint } from "./water-editor-links";
import { ApiStatus } from "./water-collections";
import styles from "./water-editor.module.css";
type Props = { send: (input: object) => Promise<unknown>; changed: (dirty: boolean) => void };
type Board = ReturnType<typeof qualityBoard>;
type Row = Board["records"][number];
const states = { pending: "Tekshirilmagan", compared: "Solishtirildi", verified: "Tasdiqlangan", disputed: "Tafovut" };
const stages = {
  initiative: "Tashabbus",
  plan: "Tasdiqlangan reja",
  ongoing: "Jarayonda",
  completed: "Yakunlangan loyiha",
  result: "Rasmiy natija",
  unknown: "Yetarli dalil yo‘q",
};
const origins = {
  unknown: "Tekshirilmagan",
  official: "Rasmiy tarjima",
  independent: "Mustaqil tarjima, til tekshiruvi kutilmoqda",
  reviewed: "Til tekshiruvidan o‘tgan",
};
const links: Record<string, string> = {
  ok: "Ishlaydi",
  redirect: "Yo‘naltirilgan",
  broken: "Ishlamaydi",
  unknown: "Hozir tekshirib bo‘lmaydi",
};
function Detail({ row, send, changed, refresh }: { row: Row; refresh: () => void } & Props) {
  const t = useCmsText();
  const [data, set] = useState(row.data);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [dirty, edit] = useState(false);
  const region = row.id.startsWith("region:");
  function change(k: string, v: string) {
    set({ ...data, [k]: v });
    changed(true);
    edit(true);
  }
  async function apply(action: string) {
    wait(true);
    try {
      await send({ action, url: row.url, id: row.id, hash: row.hash, revision: row.revision, data });
      changed(false);
      refresh();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const sum = ["2025", "2026", "2027", "2028"].reduce((s, k) => s + Number(data[k]), 0);
  return (
    <details className={styles.version}>
      <summary>
        {row.title} · {t(row.stale ? "Eskirgan" : states[data.status as keyof typeof states])} ·{" "}
        {t(stages[data.stage as keyof typeof stages])}
        <small>
          {row.id} · {row.live ? t("Nashrda") : t("Qoralama")} · {row.updated.slice(0, 10)}
        </small>
      </summary>
      <fieldset className={styles.form} disabled={busy}>
        {row.eligible && row.trusted && (
          <div>
            <a href={row.url} target="_blank" rel="noreferrer">
              {row.url} ↗
            </a>
            <p>
              {t(links[row.link?.status || ""] || "Tekshirilmagan")} · {row.link?.checked}
            </p>
            <button disabled={dirty} onClick={() => apply("check-link")}>
              {t("Havolani tekshirish")}
            </button>
          </div>
        )}
        {region && (
          <>
            <div className={styles.fields}>
              {["2025", "2026", "2027", "2028", "total"].map((k) => (
                <label key={k}>
                  {k === "total" ? t("Jami") : k} · km
                  <input value={data[k]} onChange={(e) => change(k, e.target.value)} />
                </label>
              ))}
            </div>
            {Math.round(sum * 10) !== Math.round(Number(data.total) * 10) && (
              <p className={styles.error}>
                {t("Tafovut")} · {sum.toFixed(1)} / {data.total} km
              </p>
            )}
          </>
        )}
        <div className={styles.fields}>
          {Object.entries({ status: states, stage: stages, origin: origins }).map(([key, options]) =>
            region && key !== "status" ? null : (
              <label key={key}>
                {t(key === "stage" ? "Loyiha" : key === "status" ? "Holat" : "Tarjimalar")}
                <select value={data[key]} onChange={(e) => change(key, e.target.value)}>
                  {Object.entries(options).map(([k, v]) => (
                    <option key={k} value={k}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              </label>
            ),
          )}
        </div>
        <label>
          {t("Izoh")}
          <textarea rows={3} value={data.note} onChange={(e) => change("note", e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        {dirty && (
          <button
            type="button"
            onClick={() => {
              set(row.data);
              edit(false);
              changed(false);
            }}
          >
            {t("Bekor qilish")}
          </button>
        )}
        <button className={styles.primary} onClick={() => apply("review")}>
          {t("Saqlash")}
        </button>
      </fieldset>
    </details>
  );
}
export function QualityPanel({ send, changed }: Props) {
  const locale = useLocale(),
    t = useCmsText();
  const response = useWaterApi<Board>(editorEndpoint + "?lookup=quality");
  const [query, search] = useState(""),
    [state, filter] = useState("");
  const [active, select] = useState("");
  if (response.state !== "success") return <ApiStatus result={response} loading={t("Yuklanmoqda…")} />;
  const { records, areas, staleTranslations } = response.data;
  const metrics = records.filter((r) => r.id.startsWith("metric:"));
  const stats = {
    "Ishonchli domen": records.filter((r) => r.trusted).length,
    "Eskirgan tarjimalar": staleTranslations,
    "Tekshirilgan havolalar": new Set(records.filter((r) => r.link).map((r) => r.url)).size,
    Tasdiqlangan: records.filter((r) => !r.stale && r.data.status === "verified").length,
    Solishtirildi: records.filter((r) => !r.stale && r.data.status === "compared").length,
    Tekshirilmagan: records.filter((r) => r.data.status === "pending").length,
    Eskirgan: records.filter((r) => r.stale).length,
    "Tarjimalar · −": records.reduce((s, r) => s + r.missing, 0),
    Ishlamaydi: new Set(records.filter((r) => r.link?.status === "broken").map((r) => r.url)).size,
    Statistika: metrics.filter((r) => r.trusted).length + "/" + metrics.length,
    Hududlar: areas.filter((r) => r.revision).length + "/" + areas.length,
  };
  const props = {
    send,
    changed: (v: boolean) => {
      changed(v);
      if (!v) select("");
    },
    refresh: response.retry,
  };
  return (
    <section className={styles.surface}>
      <h2>{t("Kontent sifati")}</h2>
      <div className={styles.stats}>
        {Object.entries(stats).map(([k, v]) => (
          <div key={k}>
            <strong>{v}</strong>
            {k.endsWith("−") ? t("Tarjimalar") + " · " + t("Yetishmaydi") : t(k)}
          </div>
        ))}
      </div>
      <details hidden={!!active && !active.startsWith("region:")}>
        <summary>{t("Hududiy rejalar")} · 2025–2028 · km</summary>
        {areas
          .filter((r) => !active || r.id === active)
          .map((r) =>
            r.revision ? (
              <Detail
                key={r.id}
                row={{ ...r, title: r.mhobt + " · " + r.names[locale] + " · " + r.data.total + " km" }}
                {...props}
                changed={(v) => {
                  select(v ? r.id : "");
                  changed(v);
                }}
              />
            ) : (
              <p key={r.id}>
                {r.names[locale]} · {t("Ma’lumot mavjud emas")}
              </p>
            ),
          )}
      </details>
      <div className={styles.fields}>
        <input disabled={!!active} placeholder={t("Qidirish")} value={query} onChange={(e) => search(e.target.value)} />
        <select disabled={!!active} value={state} onChange={(e) => filter(e.target.value)}>
          <option value="">{t("Barchasi")}</option>
          {Object.entries({
            ...states,
            ...stages,
            ok: links.ok,
            redirect: links.redirect,
            broken: links.broken,
            unavailable: links.unknown,
            stale: "Eskirgan",
          }).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </select>
      </div>
      {records
        .filter(
          (r) =>
            r.id === active ||
            ((!state ||
              [
                r.data.status,
                r.data.stage,
                r.link?.status === "unknown" ? "unavailable" : r.link?.status,
                r.stale ? "stale" : "",
              ].includes(state)) &&
              (r.id + r.title + r.url).toLowerCase().includes(query.toLowerCase())),
        )
        .map((r) => (
          <div key={r.id} hidden={!!active && active !== r.id}>
            <Detail
              row={r}
              {...props}
              changed={(v) => {
                select(v ? r.id : "");
                changed(v);
              }}
            />
          </div>
        ))}
    </section>
  );
}
