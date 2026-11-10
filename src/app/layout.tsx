import type { Metadata } from "next";
import "./globals.css";
import { getLocale } from "@/lib/i18n/server";
import { LanguageProvider } from "@/components/language-provider";

export const metadata: Metadata = {
  title: "Time Friend — Grow with time",
  description: "Make room for what matters. Turn meaningful goals into small steps.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return <html lang={locale === "zh" ? "zh-CN" : "en"}><body><LanguageProvider locale={locale}>{children}</LanguageProvider></body></html>;
}
