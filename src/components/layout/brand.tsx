import { Landmark } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Brand() {
  const t = await getTranslations("brand");

  return (
    <Link href="/" className="brand">
      <span className="brand-mark"><Landmark size={22} strokeWidth={1.55} aria-hidden="true" /></span>
      <span>
        <span className="brand-title">{t("name")}</span>
        <span className="brand-subtitle">{t("descriptor")}</span>
      </span>
    </Link>
  );
}
