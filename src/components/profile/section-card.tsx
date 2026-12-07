import { getTranslations } from "next-intl/server";
import { sectionIcons } from "@/components/section-icons";
import { Link } from "@/i18n/navigation";
import type { Section } from "@/lib/sections";

export async function SectionCard({ section }: { section: Section }) {
  const t = await getTranslations("sections");
  const Icon = sectionIcons[section];

  return (
    <Link href={`/${section}`} className="section-card">
      <span className="section-icon"><Icon size={23} strokeWidth={1.65} aria-hidden="true" /></span>
      <h3>{t(`${section}.title`)}</h3>
      <p>{t(`${section}.description`)}</p>
    </Link>
  );
}
