import { readFileSync } from "node:fs";
import { cabinet } from "../src/data/government-document.ts";
export function cmsDefaults({ coverage, biography }) {
  const { through, checked } = JSON.parse(coverage);
  const bio = JSON.parse(biography);
  const profile = { water: "" };
  for (const [key, value] of Object.entries(bio)) {
    if (typeof value === "string") profile[key] = value;
    if (Array.isArray(value))
      value.forEach((item, i) => {
        for (const k of ["period", "text"]) if (item[k]) profile[key + "." + i + "." + k] = item[k];
        profile["archive." + (item.date || key + i)] = "";
      });
  }
  const settings = {
    through,
    checked,
    domains: "president.uz,www.president.uz,gov.uz,api-portal.gov.uz,www.lex.uz,lex.uz",
    featured: "pf-6024,pq-144,pq-250",
    metrics: "",
    portrait: "",
  };
  const supplement = { ...cabinet, edition: "2025-03-03", archived: "" };
  for (const lang of ["uz", "ru", "en"]) {
    const { home, meta, water, sections } = JSON.parse(
      readFileSync(new URL("../src/messages/" + lang + ".json", import.meta.url)),
    );
    for (const [k, v] of Object.entries({
      headline: home.headline,
      description: home.description,
      seo: meta.siteName,
      summary: meta.description,
    }))
      settings[k + "." + lang] = v;
    for (const [key, section] of Object.entries(sections)) {
      settings["seo." + key + "." + lang] = section.title;
      settings["summary." + key + "." + lang] = section.description;
    }
    supplement["title." + lang] = water.cabinetTitle;
    for (const [date, id] of [
      ["2021-10-24", "4742"],
      ["2023-07-09", "6274"],
    ]) {
      if (bio.presidency.some((row) => row.date === date)) continue;
      profile["event." + date + "." + lang] = water.election;
      profile["url." + date] = "https://president.uz/oz/lists/view/" + id;
      profile["archive." + date] = "";
    }
  }
  return Object.entries({ profile, settings, supplement }).map(([name, obj]) => {
    const value = JSON.stringify(obj);
    return { name, draft: value, live: value, state: "published", revision: 0 };
  });
}
export function seedCms(db) {
  const profile = db.prepare("SELECT coverage,biography FROM president_profile").get();
  for (const { name, draft } of cmsDefaults(profile)) {
    db.prepare("INSERT OR IGNORE INTO president_config VALUES(?,?,?,'published',0)").run(name, draft, draft);
  }
}
