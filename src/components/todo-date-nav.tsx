"use client";
import { useTranslations } from "@/components/language-provider";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { validDay } from "@/lib/calendar";

export function TodoDateNav({ today, tomorrow, selected, all }: { today: string; tomorrow: string; selected: string; all: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  return <div className="todo-date-nav"><nav aria-label={t("To-do dates")}><Link href={`/todos?date=${today}`} aria-current={!all && selected === today ? "page" : undefined}>{t("Today")}</Link><Link href={`/todos?date=${tomorrow}`} aria-current={!all && selected === tomorrow ? "page" : undefined}>{t("Tomorrow")}</Link><Link href="/todos?view=all" aria-current={all ? "page" : undefined}>{t("All")}</Link></nav><label>{t("Choose a day")}<input type="date" value={selected} onChange={(event) => { if (validDay(event.target.value)) router.push(`/todos?date=${event.target.value}`, { scroll: false }); }} /></label></div>;
}
