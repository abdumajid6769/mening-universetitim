export const sectionGroups = {
  explore: ["biography", "career", "timeline", "water-reforms"],
  evidence: ["documents", "statistics", "sources"],
} as const;

export const sections = [...sectionGroups.explore, ...sectionGroups.evidence];
export type Section = (typeof sections)[number];

export function isSection(value: string): value is Section {
  return sections.some((section) => section === value);
}
