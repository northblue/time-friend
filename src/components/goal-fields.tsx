"use client";
import { useTranslations } from "@/components/language-provider";

export function GoalFields({ prefix = "goal" }: { prefix?: string }) {
  const t = useTranslations();
  return <>
    <label htmlFor={`${prefix}-title`}>{t("Goal or project title")}</label><input name="title" id={`${prefix}-title`} required maxLength={160} placeholder={t("e.g. Vision Friend")} />
    <label htmlFor={`${prefix}-horizon`}>{t("Time horizon")}</label><select name="horizon" id={`${prefix}-horizon`} defaultValue="LONG_TERM"><option value="LONG_TERM">{t("Long term")}</option><option value="SHORT_TERM">{t("Short term")}</option></select>
    <label htmlFor={`${prefix}-description`}>{t("Why this matters")}<span className="optional">{t("(optional)")}</span></label><textarea name="description" id={`${prefix}-description`} maxLength={2000} rows={3} />
    <label htmlFor={`${prefix}-target`}>{t("Target date")}<span className="optional">{t("(optional)")}</span></label><input name="targetDate" id={`${prefix}-target`} type="date" />
  </>;
}
