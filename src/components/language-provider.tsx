"use client";
import { createContext, useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { translator, type Locale } from "@/lib/i18n/messages";
const LanguageContext = createContext<Locale>("en");
export function useLocale() { return useContext(LanguageContext); }
export function useTranslations() { return translator(useLocale()); }
export function LanguageProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  return <LanguageContext.Provider value={locale}><div className="language-switch"><label>{locale === "zh" ? "语言" : "Language"}<select aria-label={locale === "zh" ? "界面语言" : "Interface language"} value={locale} disabled={pending || saving} onChange={async (event) => {
    const next = event.target.value;
    setError(false); setSaving(true);
    try {
      const response = await fetch("/api/language", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: next }) });
      if (!response.ok) throw new Error();
      startTransition(() => router.refresh());
    } catch { setError(true); } finally { setSaving(false); }
  }}><option value="en">English</option><option value="zh">中文</option></select></label>{error && <span role="alert">{locale === "zh" ? "切换失败，请重试。" : "Please retry."}</span>}</div>{children}</LanguageContext.Provider>;
}
