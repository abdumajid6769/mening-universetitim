import { BookOpen, BriefcaseBusiness, ChartNoAxesCombined, Droplets, FileText, History, LibraryBig } from "lucide-react";
import type { Section } from "@/lib/sections";

export const sectionIcons = {
  biography: BookOpen,
  career: BriefcaseBusiness,
  timeline: History,
  "water-reforms": Droplets,
  documents: FileText,
  statistics: ChartNoAxesCombined,
  sources: LibraryBig,
} satisfies Record<Section, typeof BookOpen>;
