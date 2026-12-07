import { biography } from "@/data/biography";
import { documents } from "@/data/documents";
import { sourceLinks } from "@/data/sources";
import { statistics } from "@/data/statistics";
import { waterReforms } from "@/data/water-reforms";
import type { Locale } from "@/i18n/routing";
import type { Citation, StatisticSeries } from "@/types/content";
import type { Section } from "./sections";

type Collection = Exclude<Section, "sources">;
type Entry = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  citations: readonly Citation[];
  series?: StatisticSeries;
};

export function getEntries(section: Collection, locale: Locale): Entry[] {
  switch (section) {
    case "biography":
    case "career":
    case "timeline":
      return biography
        .filter(({ category }) => category === (section === "timeline" ? "presidency" : section))
        .map((entry) => ({
          id: entry.id,
          title: entry.title[locale],
          subtitle: entry.date,
          description: entry.description[locale],
          citations: entry.citations,
        }));
    case "water-reforms":
      return waterReforms.map((entry) => ({
        id: entry.id,
        title: entry.title[locale],
        subtitle: entry.adoptedOn,
        description: entry.summary[locale],
        citations: entry.citations,
      }));
    case "documents":
      return documents.map((entry) => ({
        id: entry.id,
        title: entry.title[locale],
        subtitle: entry.reference,
        citations: entry.citations,
      }));
    case "statistics":
      return statistics.map((series) => ({
        id: series.id,
        title: series.title[locale],
        subtitle: series.unit[locale],
        citations: series.citations,
        series,
      }));
  }
}

export function getCollectionReference(section: Collection, locale: Locale) {
  switch (section) {
    case "biography":
    case "career":
      return { key: "biography", url: sourceLinks.presidency.biography[locale] } as const;
    case "timeline":
      return { key: "presidency", url: sourceLinks.presidency.url } as const;
    case "documents":
    case "water-reforms":
      return { key: "legislation", url: sourceLinks.legislation.url } as const;
    case "statistics":
      return null;
  }
}
