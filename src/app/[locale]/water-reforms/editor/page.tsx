import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { WaterEditor } from "@/components/profile/water-editor";
import { editorConfiguration, editorCookieName, validEditorCookie } from "@/lib/president-water-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Prezident bo‘limi boshqaruvi", robots: { index: false, follow: false } };

export default async function EditorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "uz") notFound();
  setRequestLocale(locale);
  const config = editorConfiguration();
  const token = (await cookies()).get(editorCookieName)?.value;
  let authenticated = false;
  let unavailable = false;
  try { authenticated = !!config && validEditorCookie(token, config); }
  catch { unavailable = true; }
  return <WaterEditor enabled={!!config} authenticated={authenticated} unavailable={unavailable} />;
}
