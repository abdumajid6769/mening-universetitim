import type { Locale } from "@/i18n/routing";

export type LocalizedText = Readonly<Record<Locale, string>>;

export interface Citation {
  readonly sourceId: string;
  readonly url: string;
}

interface SourcedRecord {
  readonly id: string;
  readonly title: LocalizedText;
  readonly citations: readonly [Citation, ...Citation[]];
}

export interface BiographyEntry extends SourcedRecord {
  readonly category: "biography" | "career" | "presidency";
  readonly date: string;
  readonly description: LocalizedText;
}

export interface WaterReform extends SourcedRecord {
  readonly adoptedOn: string;
  readonly summary: LocalizedText;
  readonly documentIds: readonly string[];
}

export interface GovernmentDocument extends SourcedRecord {
  readonly reference: string;
  readonly issuedOn: string;
}

export interface StatisticSeries extends SourcedRecord {
  readonly unit: LocalizedText;
  readonly observations: readonly { readonly period: string; readonly value: number }[];
}
