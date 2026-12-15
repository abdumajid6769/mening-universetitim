import { published } from "./cms";
import * as db from "./president-water-db";
import { translator } from "./water-translations";
import type { Reform, Source, DocumentRecord, Metric } from "@/types/president-water";
import en from "@/messages/en.json";
import ru from "@/messages/ru.json";
import uz from "@/messages/uz.json";

export function waterMessages(language: string | null) {
  const locale = language === "ru" || language === "en" ? language : "uz";
  return { uz, ru, en }[locale].water;
}
export function localizedWater(language: string | null) {
  const locale = language === "ru" || language === "en" ? language : "uz";
  const messages = waterMessages(locale);
  const cabinet = published("supplement");
  const apply =
    locale === "uz"
      ? () => {}
      : db.accessPresidentDatabase((connection) => translator(connection, locale, messages.missing));
  function source(value: Source) {
    apply("source", value.url, value);
  }
  function metric(value: Metric) {
    apply("metric", value.id, value);
    if (value.source) source(value.source);
  }
  function event<T extends Reform | DocumentRecord>(value: T) {
    apply("reform", value.id, value);
    if (value.document) apply("document", value.id, value.document);
    if ("metric" in value && value.metric) metric(value.metric);
    if ("additionalSources" in value) value.additionalSources?.forEach(source);
    if ("details" in value) {
      if (!cabinet.archived && value.id === cabinet.reform)
        value.supplement = { number: cabinet.number, url: cabinet.url, title: cabinet["title." + locale] };
      value.files = value.publishedFiles?.map((file) => ({
        id: file.id,
        alt: file[locale],
        title: file.title,
        mime: file.mime,
      }));
      delete value.publishedFiles;
    }
    source(value.source);
    return value;
  }
  function getProfile() {
    const profile = db.getProfile();
    apply("profile", "1", profile.biography);
    source(profile.biography.source);
    for (const item of profile.biography.presidency) if (item.source) source(item.source);
    const config = published("profile"),
      b = profile.biography;
    b.career = b.career.filter((_, i) => !config["archive.career" + i]);
    for (const key of Object.keys(config)) {
      if (!key.startsWith("event.") || !key.endsWith("." + locale)) continue;
      const date = key.split(".")[1];
      if (!b.presidency.some((p) => p.date === date))
        b.presidency.push({ date, text: config[key], source: { ...b.source, url: config["url." + date] } });
    }
    b.presidency = b.presidency
      .filter((item) => !config["archive." + item.date])
      .sort((a, b) => a.date.localeCompare(b.date));
    return profile;
  }
  const scopes = new WeakMap<Metric, Metric["scope"]>();
  function getMetrics() {
    return db.getMetrics().map((record) => {
      const { metric: value } = record;
      scopes.set(value, value.scope);
      value.region = record.region;
      if (record.parentId) {
        const holder = { region: value.region };
        apply("reform", record.parentId, holder);
        value.region = holder.region;
      }
      metric(value);
      record.region = value.region;
      delete value.region;
      delete record.parentId;
      source(record.source);
      return record;
    });
  }
  const getDocuments = () => db.getDocuments().map(event);
  const getSources = () =>
    db.getSources().map((item) => {
      source(item);
      return item;
    });
  return {
    messages,
    cabinet,
    locale,
    scope: (metric: Metric) => scopes.get(metric),
    getProfile,
    getDocuments,
    getMetrics,
    getSources,
    getReforms: () => db.getReforms().map(event),
    getReform: (id: string) => {
      const found = db.getReform(id);
      return found && event(found);
    },
    getReformsForSource: (url: string) => db.getReformsForSource(url).map(event),
    getOverview: () => ({ ...getProfile(), documents: getDocuments(), metrics: getMetrics(), sources: getSources() }),
  };
}
