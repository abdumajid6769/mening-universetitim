"use client";
import { useCmsText } from "./cms-text";
import { createPortal } from "react-dom";
import { useState, type ReactNode } from "react";
import Image from "next/image";
import { NextIntlClientProvider } from "next-intl";
import uz from "@/messages/uz.json";
import ru from "@/messages/ru.json";
import en from "@/messages/en.json";
import type { dashboard } from "@/lib/cms-admin";
import type { Fields } from "@/lib/cms";
import { editorStates, type EditorEntity, type EditorState } from "@/types/president-editor";
import type { Reform } from "@/types/president-water";
import { EventDetails } from "./water-timeline";
import { editorEndpoint } from "./water-editor-links";
import styles from "./water-editor.module.css";
import publicStyles from "./president-water.module.css";

export type Board = ReturnType<typeof dashboard>;
export const menu: Fields = {
  atlas:"Xarita ma’lumotlari",
  quality: "Kontent sifati",
  home: "Umumiy boshqaruv",
  reform: "Suv islohotlari",
  document: "Hujjatlar",
  metric: "Statistik ko‘rsatkichlar",
  profile: "Prezident tarjimayi holi",
  source: "Rasmiy manbalar",
  translations: "Tarjimalar",
  media: "Media kutubxonasi",
  history: "Versiyalar tarixi",
  archive: "Arxiv",
  settings: "Sayt sozlamalari",
  supplement: "Qo‘shimcha hujjat",
};
const labels: Fields = {
  biography: "Tarjimayi hol",
  timeline: "Xronologiya",
  "water-reforms": "Suv islohotlari",
  documents: "Hujjatlar",
  statistics: "Statistika",
  sources: "Manbalar",
  body: "Batafsil",
  work: "Amalga oshirilgan ish",
  plan: "Kelajakdagi reja",
  fullName: "To‘liq ism",
  birthDate: "Tug‘ilgan sana",
  birthplace: "Tug‘ilgan joy",
  education: "Ta’lim",
  specialty: "Mutaxassislik",
  intro: "Qisqacha tarjimayi hol",
  water: "Suv xo‘jaligidagi faoliyati",
  career: "Mehnat faoliyati",
  presidency: "Prezidentlik",
  period: "Davr",
  text: "Matn",
  event: "Tarixiy voqea",
  url: "Manba URL",
  through: "Qamrov oxiri",
  checked: "Tekshirilgan sana",
  domains: "Ishonchli domenlar (vergul bilan)",
  featured: "Tanlangan islohotlar",
  metrics: "Tanlangan natijalar",
  portrait: "Portret",
  headline: "Bosh sarlavha",
  description: "Tavsif",
  seo: "SEO sarlavhasi",
  summary: "SEO tavsifi",
  title: "Sarlavha yoki tavsif",
  author: "Muallif",
  source: "Rasmiy manba URL",
  license: "Litsenziya",
  uz: "UZ · muqobil matn",
  ru: "RU · muqobil matn",
  en: "EN · muqobil matn",
  edition: "Tahrir sanasi",
  date: "Sana",
  number: "Raqam",
  reform: "Islohot ID",
  archive: "Arxiv",
  archived: "Arxiv",
};
const label = (k: string, t: (v: string) => string) =>
  k
    .split(".")
    .map((p, i) =>
      i && ["uz", "ru", "en"].includes(p)
        ? p.toUpperCase()
        : ["uz", "ru", "en"].includes(p)
          ? p.toUpperCase() + " · " + t("muqobil matn")
          : t(labels[p] || p),
    )
    .join(" · ");
const fileUrl = "/api/president-water/media/";
function Viewport({ width, children }: { width: number; children: ReactNode }) {
  const t = useCmsText();
  const [root, mount] = useState<HTMLElement | null>(null);
  return (
    <div style={{ overflowX: "auto" }}>
      <iframe
        title={t("Sahifa namunasi")}
        sandbox="allow-same-origin"
        style={{ width, maxWidth: "none", height: 580, border: 0 }}
        onLoad={(e) => {
          const doc = e.currentTarget.contentDocument;
          if (!doc) return;
          document
            .querySelectorAll('link[rel="stylesheet"],style')
            .forEach((node) => doc.head.append(node.cloneNode(true)));
          doc.documentElement.className = document.documentElement.className;
          doc.body.className = document.body.className;
          mount(doc.body);
        }}
        srcDoc="<!doctype html><html><head></head><body></body></html>"
      />
      {root && createPortal(children, root)}
    </div>
  );
}
export function Preview({ data, locale = "uz", entity }: { data: Fields; locale?: string; entity: string }) {
  const t = useCmsText();
  const [width, setWidth] = useState(1100);
  const messages = locale === "ru" ? ru : locale === "en" ? en : uz;
  const event = {
    ...data,
    details: {
      issue: data.issue || data["details.issue"],
      action: data.action || data["details.action"],
      outcome: data.outcome || data["details.outcome"],
      body: data.body || data["details.body"],
      work: data.work || data["details.work"],
      plan: data.plan || data["details.plan"],
    },
    source: { name: data.sourceUrl },
    files: data.cover && /^[a-f0-9]{64}$/.test(data.cover) ? [{ id: data.cover, alt: "", title: "" }] : [],
    checkedAt: undefined,
  } as unknown as Reform;
  return (
    <details className={styles.preview}>
      <summary>
        {t("Oldindan ko‘rish")} · {locale.toUpperCase()}
      </summary>
      {["Kompyuter", "Planshet", "Mobil"].map((v, i) => (
        <button
          key={v}
          type="button"
          aria-pressed={width === [1100, 768, 375][i]}
          onClick={() => setWidth([1100, 768, 375][i])}
        >
          {t(v)}
        </button>
      ))}
      <Viewport width={width}>
        <NextIntlClientProvider messages={messages} locale={locale as "uz" | "ru" | "en"}>
          <div className={publicStyles.page} style={{ maxWidth: width, margin: "auto" }}>
            <article className="page-wrap edition story">
              <h1>{data.title || data.label || data.fullName || data["headline." + locale]}</h1>
              <strong>{data.region}</strong>
              <p>{data.summary || data.intro || data["description." + locale]}</p>
              {entity === "reform" ? (
                <EventDetails event={event} />
              ) : (
                Object.entries(data).map(([k, v]) => v && <p key={k}>{v}</p>)
              )}
            </article>
          </div>
        </NextIntlClientProvider>
      </Viewport>
    </details>
  );
}
type Version = {
  id: number;
  entity: string;
  record_key: string;
  previous: string;
  next: string;
  actor: string;
  created: string;
  reason: string;
};
type FileItem = { id: string; mime: string; revision: number; data: Fields; used: string[]; drafts: string[] };
type ConfigKey = "profile" | "settings" | "supplement";
export function CmsPanel({
  board,
  tab,
  send,
  refresh,
  open,
  changed,
}: {
  board: Board;
  tab: string;
  send: (body: object) => Promise<unknown>;
  refresh: () => void;
  open: (e: string, k: string) => void;
  changed: (dirty: boolean) => void;
}) {
  const t = useCmsText();
  const [event, add] = useState<Fields>({});
  const config = ["profile", "settings", "supplement"].includes(tab) ? board[tab as ConfigKey] : undefined;
  const files = board.media as unknown as FileItem[];
  const [item, select] = useState<FileItem>();
  const blank = { title: "", author: "", source: "", license: "", uz: "", ru: "", en: "" };
  const [data, set] = useState<Fields>(config?.data || blank);
  const [file, upload] = useState<File>();
  const [lang, language] = useState("uz");
  const [q, search] = useState("");
  const [reason, note] = useState("");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [dirty, mark] = useState(false);
  function update(k: string, v: string) {
    set({ ...data, [k]: v });
    changed(true);
    mark(true);
  }
  async function run(body: object) {
    wait(true);
    try {
      await send(body);
      changed(false);
      refresh();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function saveMedia() {
    if (item) return run({ action: "media", id: item.id, revision: item.revision, data, reason });
    if (!file || file.size > 5242880) return fail(t("5 MB gacha fayl tanlang."));
    const reader = new FileReader();
    reader.onload = () => run({ action: "media", payload: String(reader.result).split(",")[1], data, reason });
    reader.readAsDataURL(file);
  }
  async function restore(v: Version, values: Fields) {
    if (!confirm(t("Ushbu versiya qiymatlarini tiklaysizmi?"))) return;
    const [entity, locale] = v.entity.split("."),
      key = v.record_key,
      reason = "Tiklash #" + v.id;
    try {
      if (locale) {
        const res = await fetch(editorEndpoint + "?lookup=translations&locale=" + locale);
        const row = (await res.json()).find(
          (r: { entity: string; key: string }) => r.entity === entity && r.key === key,
        );
        if (!row) throw Error(t("Asl nusxa nashrda emas."));
        return run({
          action: "translation",
          operation: "save",
          entity,
          key,
          locale,
          reason,
          data: values,
          revision: row.revision,
          hash: row.hash,
        });
      }
      if (entity === "media")
        return run({
          action: "media",
          id: key,
          revision: files.find((f) => f.id === key)?.revision,
          data: values,
          reason,
        });
      if (["profile", "settings", "supplement"].includes(entity))
        return run({
          action: "config",
          operation: "save",
          name: entity,
          revision: board[entity as ConfigKey].revision,
          data: values,
          reason,
        });
      const r = board.records.find((r) => r.entity === entity && r.key === key);
      if (r && "revision" in r) return run({ action: "save", entity, key, revision: r.revision, data: values, reason });
    } catch (e) {
      fail((e as Error).message);
    }
  }
  const records = board.records;
  const counts = {
    "Jami yozuvlar": records.length,
    Nashrda: records.filter((r) => r.live).length,
    Qoralama: records.filter((r) => r.state === "draft").length,
    Tekshirilgan: records.filter((r) => r.state === "reviewed").length,
    Arxivda: records.filter((r) => r.state === "archived").length,
  };
  const matches = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  const history = board.history as unknown as Version[];
  return (
    <section className={styles.surface}>
      <h2>{t(menu[tab])}</h2>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {tab === "home" && (
        <>
          <div className={styles.stats}>
            {Object.entries(counts).map(([k, v]) => (
              <div key={k}>
                <strong>{v}</strong>
                {t(k)}
              </div>
            ))}
          </div>
          <h3>{t("Tarjimalar")} · RU / EN</h3>
          <div className={styles.stats}>
            {Object.entries({ ...editorStates, missing: "Yetishmaydi", stale: "Eskirgan" })
              .filter(([k]) => k !== "archived")
              .map(([k, title]) => (
                <div key={k}>
                  <strong>{board.translations.filter((t) => t === k).length}</strong>
                  {t(title)}
                </div>
              ))}
          </div>
          <h3>{t("So‘nggi tahrirlar")}</h3>
        </>
      )}
      {["history", "archive", "media"].includes(tab) && (
        <input type="search" placeholder={t("Qidirish")} value={q} onChange={(e) => search(e.target.value)} />
      )}
      {tab === "archive" && (
        <div className={styles.records}>
          {Object.entries(board.profile.live)
            .filter(([k, v]) => k.startsWith("archive.") && v)
            .map(([k]) => (
              <button key={k} onClick={() => open("profile", k)}>
                {t("Tarjimayi hol")} · {k.slice(8)}
              </button>
            ))}
          {board.supplement.live.archived && (
            <button onClick={() => open("supplement", "")}>{board.supplement.live.number}</button>
          )}
          {records
            .filter((r) => r.state === "archived" && matches(r.title))
            .map((r) => (
              <button key={r.entity + r.key} onClick={() => open(r.entity as EditorEntity, r.key)}>
                {r.title}
              </button>
            ))}
        </div>
      )}
      {["home", "history"].includes(tab) &&
        history
          .filter((v) => matches(v.record_key + v.actor + v.reason))
          .slice(0, tab === "home" ? 6 : undefined)
          .map((v) => {
            const prior = JSON.parse(v.previous),
              next = JSON.parse(v.next);
            const before: Fields = prior?.data || {},
              after: Fields = next.data;
            const action: Fields = {
              save: "Saqlash",
              verify: "Tekshirish",
              publish: "Nashr",
              archive: "Arxivlash",
              restore: "Arxivdan tiklash",
              unpublish: "Nashrdan olish",
            };
            return (
              <details key={v.id} className={styles.version}>
                <summary>
                  #{v.id} · {v.record_key} · {v.reason.replace(/^[a-z]+/, (token) => t(action[token] || token))}
                  <small>
                    {v.actor} · {new Date(v.created).toLocaleString("uz")}
                  </small>
                </summary>
                <div className={styles.fields}>
                  {[before, after].map((d, i) => (
                    <div key={i}>
                      <h3>
                        {t(i ? "Yangi qiymat" : "Oldingi qiymat")} ·{" "}
                        {t(editorStates[(i ? next : prior)?.state as EditorState])}
                      </h3>
                      {Object.entries(d).map(([k, value]) => (
                        <p key={k}>
                          <b>{label(k, t)}</b> {value}
                        </p>
                      ))}
                      {v.entity!=="atlas" && v.entity !== "quality" && Object.keys(d).length > 0 && (
                        <button disabled={busy} onClick={() => restore(v, d)}>
                          {t("Versiyani tiklash")}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
      {tab === "home" &&
        !history.length &&
        board.recent.map((r) => (
          <div key={String(r.entity) + String(r.record_key)} className={styles.version}>
            {t(menu[String(r.entity)])} · {String(r.record_key)}
            <small>{String(r.changed_at)}</small>
          </div>
        ))}
      {tab === "media" && (
        <>
          <p>{t("Tavsif qayta nashrda yangilanadi.")}</p>
          <div className={styles.files}>
            {files
              .filter((f) => matches(Object.values(f.data).join(" ")))
              .map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    select(f);
                    set(f.data);
                  }}
                >
                  {f.mime === "image/webp" ? (
                    <Image unoptimized width={160} height={110} src={fileUrl + f.id} alt={f.data.uz} />
                  ) : (
                    "PDF"
                  )}
                  {f.data.title}
                  <small>{[...f.used, ...f.drafts].join(", ") || t("Biriktirilmagan")}</small>
                </button>
              ))}
          </div>
          {item ? (
            <>
              <a target="_blank" rel="noreferrer" href={fileUrl + item.id}>
                {t("Faylni ko‘rish")} ↗
              </a>{" "}
              <button
                onClick={() => {
                  select(undefined);
                  set(blank);
                }}
              >
                {t("Yangi fayl")}
              </button>
            </>
          ) : (
            <label>
              JPG, PNG, WebP, PDF · 5 MB
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => upload(e.target.files?.[0])}
              />
            </label>
          )}
        </>
      )}
      {(config || tab === "media") && (
        <fieldset disabled={busy} className={styles.form}>
          {config && (
            <p>
              {t(editorStates[config.state as EditorState])} · v{config.revision}
            </p>
          )}
          {tab === "settings" && <p>{t("Uchtagacha yozuvni tanlash uchun Ctrl yoki Cmd tugmasini bosing.")}</p>}
          {tab === "profile" && <p>{t("Arxiv belgisi nashrdan so‘ng bandni yashiradi.")}</p>}
          {tab === "profile" && (
            <details>
              <summary>{t("Tarixiy band qo‘shish")}</summary>
              <p>{t("Saqlash uchun uch tilda matn kiriting")}</p>
              {["date", "url", "uz", "ru", "en"].map((k) => (
                <label key={k}>
                  {k === "date" || k === "url" ? label(k, t) : k.toUpperCase()}
                  <input
                    type={k === "date" || k === "url" ? k : "text"}
                    value={event[k] || ""}
                    onChange={(e) => {
                      add({ ...event, [k]: e.target.value });
                      changed(true);
                      mark(true);
                    }}
                  />
                </label>
              ))}
            </details>
          )}
          {config && (
            <div className={styles.tabs}>
              {["uz", "ru", "en"].map((l) => (
                <button type="button" key={l} aria-pressed={lang === l} onClick={() => language(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          )}
          <div className={styles.fields}>
            {Object.entries(data).map(([k, v]) => {
              if (config && /\.(uz|ru|en)$/.test(k) && !k.endsWith("." + lang)) return null;
              const options =
                k === "portrait"
                  ? files.filter((f) => f.mime === "image/webp").map((f) => [f.id, f.data.title])
                  : ["featured", "metrics"].includes(k)
                    ? records
                        .filter((r) => r.live && r.entity === (k === "featured" ? "reform" : "metric"))
                        .map((r) => [r.key, r.title])
                    : null;
              if (options)
                return (
                  <label key={k}>
                    {label(k, t)}
                    <select
                      multiple={k !== "portrait"}
                      value={k === "portrait" ? v : v.split(",")}
                      onChange={(e) => update(k, Array.from(e.target.selectedOptions, (o) => o.value).join(","))}
                    >
                      {k === "portrait" && <option value="">{t("Standart")}</option>}
                      {options.map(([id, t]) => (
                        <option key={id} value={id}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              if (k.startsWith("archive"))
                return (
                  <label key={k} className={styles.confirm}>
                    <input type="checkbox" checked={!!v} onChange={(e) => update(k, e.target.checked ? "1" : "")} />
                    {label(k, t)}
                  </label>
                );
              return (
                <label key={k}>
                  {label(k, t)}
                  {["through", "checked", "birthDate", "date", "edition"].includes(k) ? (
                    <input type="date" value={v} onChange={(e) => update(k, e.target.value)} />
                  ) : (
                    <textarea rows={v.length > 90 ? 5 : 2} value={v} onChange={(e) => update(k, e.target.value)} />
                  )}
                </label>
              );
            })}
          </div>
          <label>
            {t("O‘zgarish sababi")}
            <input value={reason} onChange={(e) => note(e.target.value)} />
          </label>
          {config ? (
            <>
              <Preview data={data} locale={lang} entity={tab} />
              <div className={styles.actions}>
                {["save", "verify", "publish"].map((operation, i) => (
                  <button
                    className={styles.primary}
                    disabled={i > 0 && (dirty || config.state !== (i === 1 ? "draft" : "reviewed"))}
                    key={operation}
                    onClick={() =>
                      run({
                        action: "config",
                        operation,
                        name: tab,
                        revision: config.revision,
                        data,
                        reason,
                        event: Object.values(event).some(Boolean) ? event : undefined,
                      })
                    }
                  >
                    {t(["Qoralamani saqlash", "Tekshirdim", "Nashr qilish"][i])}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button className={styles.primary} onClick={saveMedia}>
              {t("Faylni saqlash")}
            </button>
          )}
        </fieldset>
      )}
    </section>
  );
}
