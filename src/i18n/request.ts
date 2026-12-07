import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing, type Locale } from "./routing";

const messages = {
  uz: () => import("@/messages/uz.json"),
  ru: () => import("@/messages/ru.json"),
  en: () => import("@/messages/en.json"),
} satisfies Record<Locale, () => Promise<{ default: typeof import("@/messages/uz.json") }>>;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return { locale, messages: (await messages[locale]()).default };
});
