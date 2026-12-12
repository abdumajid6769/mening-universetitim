import { getTranslations } from "next-intl/server";

export default async function Loading() {
  const t = await getTranslations("water");
  return <div className="page-wrap skeleton" role="status">{t("loading")}</div>;
}
