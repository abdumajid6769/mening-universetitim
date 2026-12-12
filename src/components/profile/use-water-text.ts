import { useLocale, useTranslations } from "next-intl";
import { formatDate as uzDate, formatNumber as uzNumber } from "@/lib/president-water";
export function useWaterText() {
  const locale = useLocale();
  const t = useTranslations("water");
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return {
    t,
    formatDate: (iso: string) => (locale === "uz" ? uzDate(iso) : date.format(new Date(iso))),
    formatNumber: (value: number) =>
      locale === "en" ? new Intl.NumberFormat("en", { maximumFractionDigits: 15 }).format(value) : uzNumber(value),
  };
}
