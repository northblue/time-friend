import { getTranslations } from "@/lib/i18n/server";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AsyncForm } from "@/components/async-form";

export default async function GoalDetail({ params, searchParams }: { params: Promise<{ goalId: string }>; searchParams: Promise<{ error?: string }> }) {
  const t = await getTranslations();
  const user = await requireUser();
  const { goalId } = await params;
  const { error } = await searchParams;
  const goal = await (await getDb()).goal.findFirst({ where: { id: goalId, userId: user.id }, include: { subgoals: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] } } });
  if (!goal) notFound();
  const done = goal.subgoals.filter((step) => step.completedAt).length;
  const total = goal.subgoals.length;
  return <AppShell active="goals" user={user}><div className="content detail-page"><Link className="back-link" href="/goals">{t("← Back to your goals")}</Link><span className="eyebrow">{goal.horizon === "SHORT_TERM" ? t("SHORT TERM") : t("LONG TERM")}</span><h1>{goal.title}</h1>{goal.description && <p className="intro preserve-lines">{goal.description}</p>}{goal.targetDate && <p className="intro">{t("Target:")}{goal.targetDate}</p>}
    <section className="goal-card progress-card" aria-label={t("Goal progress")}><strong>{total ? `${Math.round(done / total * 100)}%` : t("Not broken down yet")}</strong><p>{t("{done} of {total} milestones complete", { done, total })}</p><progress aria-label={t("Goal progress")} value={done} max={total || 1} /></section>
    <section className="milestone-section"><h2>{t("Your small steps")}</h2>{error && <p role="alert" className="form-error">{t(error.slice(0, 200))}</p>}
      {!total && <p className="intro">{t("Give this goal its first manageable step.")}</p>}
      <ul className="milestone-list">{goal.subgoals.map((step) => <li key={step.id}><AsyncForm className="milestone-toggle-form" action={`/api/goals/${goal.id}/milestones/${step.id}`}><input name="complete" type="hidden" value={step.completedAt ? "false" : "true"} /><button className={`milestone-check ${step.completedAt ? "is-done" : ""}`} type="submit" aria-label={`${step.completedAt ? t("Undo") : t("Complete")}: ${step.title}`}>{step.completedAt ? "✓" : "○"}</button></AsyncForm><div><span className={step.completedAt ? "completed-title" : ""}>{step.title}</span>{step.plannedDate && <Link className="planned-link" href={`/goals?date=${step.plannedDate}#daily-view`}>{t("Planned for")} {step.plannedDate} ↗</Link>}</div></li>)}</ul>
      <AsyncForm action={`/api/goals/${goal.id}/milestones`} resetOnSuccess className="auth-form goal-form milestone-form"><h3>{t("Add a milestone")}</h3><label htmlFor="milestone-title">{t("A small, achievable outcome")}</label><input id="milestone-title" name="title" required maxLength={160} placeholder={t("Your next small step")} /><label htmlFor="plannedDate">{t("Plan for a day")}<span className="optional">{t("(optional)")}</span></label><input id="plannedDate" name="plannedDate" type="date" /><button className="button" type="submit">{t("Add milestone")}<span aria-hidden="true">+</span></button></AsyncForm>
    </section></div></AppShell>;
}
