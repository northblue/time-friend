"use client";
import { useLocale, useTranslations } from "@/components/language-provider";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dayInZone, monthDays, shiftMonth, validDay } from "@/lib/calendar";
import { CreateGoal } from "./create-goal";

type Step = { id: string; title: string; href: string; contextLabel: string; plannedDate: string | null; completedAt: string | null };

export function ActivityCalendar({ steps, initialDay, selectedDay }: { steps: Step[]; initialDay: string; selectedDay: string | null }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [zone, setZone] = useState("Australia/Sydney");
  const [today, setToday] = useState(initialDay);
  const selected = selectedDay && validDay(selectedDay) ? selectedDay : today;
  const [month, setMonth] = useState(selected.slice(0, 7));
  const [jump, setJump] = useState(selected);
  function choose(day: string) {
    if (!validDay(day)) return;
    setMonth(day.slice(0, 7)); setJump(day);
    router.push(`/goals?date=${day}#daily-view`, { scroll: false });
  }
  const completedDay = (step: Step) => step.completedAt ? dayInZone(new Date(step.completedAt), zone) : null;
  const records = steps.filter((step) => step.plannedDate === selected || completedDay(step) === selected);
  const doneCount = (day: string) => steps.filter((step) => completedDay(step) === day).length;
  const pendingCount = (day: string) => steps.filter((step) => step.plannedDate === day && !step.completedAt).length;
  const monthLabel = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));
  const dayLabel = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${selected}T12:00:00Z`));
  return <section className="calendar-section" aria-labelledby="calendar-title">
    <div className="section-heading"><h2 id="calendar-title">{t("Your days")}</h2><span>{t("Small steps add up.")}</span></div>
    <div className="calendar-layout"><div className="calendar-card">
      <div className="calendar-heading"><button type="button" aria-label={t("Previous month")} onClick={() => setMonth(shiftMonth(month, -1))}>←</button><h3>{monthLabel}</h3><button type="button" aria-label={t("Next month")} onClick={() => setMonth(shiftMonth(month, 1))}>→</button></div>
      <div className="calendar-week" aria-hidden="true">{(locale === "zh" ? ["一", "二", "三", "四", "五", "六", "日"] : ["M", "T", "W", "T", "F", "S", "S"]).map((day, index) => <span key={index}>{day}</span>)}</div>
      <div className="calendar-grid">{monthDays(month).map((day, index) => day ? <button type="button" key={day} onClick={() => choose(day)} aria-pressed={day === selected} aria-current={day === today ? "date" : undefined} aria-label={t("{day}: {done} completed, {pending} unfinished planned activities", { day, done: doneCount(day), pending: pendingCount(day) })} className={`calendar-day ${day === selected ? "selected" : ""} ${day === today ? "today" : ""}`}><span>{Number(day.slice(-2))}</span><span className="day-dots">{doneCount(day) > 0 && <i className="done-dot" />}{pendingCount(day) > 0 && <i className={day < today ? "overdue-dot" : "planned-dot"} />}</span></button> : <span key={`empty-${index}`} />)}</div>
      <div className="calendar-legend"><span><i className="done-dot" />{t("Completed")}</span><span><i className="planned-dot" />{t("Planned")}</span><span><i className="overdue-dot" />{t("Unfinished past plan")}</span></div>
      <form className="date-jump" onSubmit={(event) => { event.preventDefault(); choose(jump); }}><label htmlFor="jump-date">{t("Jump to a day")}</label><div><input id="jump-date" type="date" value={jump} onChange={(event) => setJump(event.target.value)} required /><button type="submit">{t("Go ↗")}</button><button type="button" onClick={() => choose(today)}>{t("Today")}</button></div></form>
      <label className="zone-label">{t("Calendar time zone")}<select value={zone} onChange={(event) => { const value = event.target.value; setZone(value); const day = dayInZone(new Date(), value); setToday(day); if (!selectedDay) setMonth(day.slice(0, 7)); }}><option value="Australia/Sydney">Australia/Sydney</option><option value="UTC">UTC</option></select></label>
    </div><div id="daily-view" className="daily-card" aria-live="polite"><span className="eyebrow">{t("A DAY AT A TIME")}</span><h3>{dayLabel}</h3><p className="daily-summary">{t("{done} completed · {pending} unfinished planned", { done: doneCount(selected), pending: pendingCount(selected) })}</p>
      {records.length ? <ul className="day-records">{records.map((step) => <li key={step.id}><span className={step.completedAt ? "record-done" : "record-pending"}>{step.completedAt ? "✓" : "○"}</span><div><Link href={step.href}>{step.title}</Link><small>{step.contextLabel}</small><small>{completedDay(step) === selected ? t("Completed on this day") : step.completedAt ? t("Planned for this day · completed on another day") : t("Planned for this day")}</small></div></li>)}</ul> : <div className="day-empty"><span aria-hidden="true">✳</span><h4>{t("A little room to breathe.")}</h4><p>{t("No activities planned or completed on this day.")}</p></div>}
      <div className="daily-actions"><Link className="text-link" href={`/todos?date=${selected}`}>{t("Plan a to-do ↗")}</Link><CreateGoal className="text-link">{t("Start a goal ↗")}</CreateGoal></div><p className="calendar-note">{t("Based on to-dos and milestones. Linked items count once. Undoing a completion removes that record. Dates are shown in")}{zone}.</p>
    </div></div></section>;
}
