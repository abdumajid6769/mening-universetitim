import type { Metadata } from "next";
import { cookies } from "next/headers";
import {hasLocale} from "next-intl";
import {routing} from "@/i18n/routing";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WaterEditor } from "@/components/profile/water-editor";
import { editorConfiguration, editorCookieName, validEditorCookie } from "@/lib/president-water-auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({params}:{params:Promise<{locale:string}>}):Promise<Metadata>{
 const {locale}=await params;
 if(!hasLocale(routing.locales,locale)) notFound();
 const t=await getTranslations({locale,namespace:"editor"});
 return {title:t("content_management"),robots:{index:false,follow:false}};
}

export default async function EditorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales,locale)) notFound();
  setRequestLocale(locale);
  const config = editorConfiguration();
  const token = (await cookies()).get(editorCookieName)?.value;
  let authenticated = false;
  let unavailable = false;
  try { authenticated = !!config && validEditorCookie(token, config); }
  catch { unavailable = true; }
  return <WaterEditor enabled={!!config} authenticated={authenticated} unavailable={unavailable} />;
}
