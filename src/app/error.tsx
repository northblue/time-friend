"use client";
import { useTranslations } from "@/components/language-provider";


export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return <main className="content"><h1>{t("A little pause.")}</h1><p>{t("Something went wrong. Please try again.")}</p><button className="button" onClick={reset}>{t("Try again")}</button></main>;
}
