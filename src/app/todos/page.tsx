import { getTranslations } from "@/lib/i18n/server";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ownedTodos } from "@/lib/todos";
import { addDays, dayInZone, validDay } from "@/lib/calendar";
import { AsyncForm } from "@/components/async-form";
import { TodoDateNav } from "@/components/todo-date-nav";

export default async function TodosPage({ searchParams }: { searchParams: Promise<{ date?: string; view?: string; error?: string }> }) {
  const t = await getTranslations();
  const user = await requireUser();
  const params = await searchParams;
  const today = dayInZone(new Date(), "Australia/Sydney");
  const tomorrow = addDays(today, 1);
  const selected = params.date && validDay(params.date) ? params.date : today;
  const all = params.view === "all";
  const unfinished = params.view === "pending";
  const [todos, goals] = await Promise.all([
    ownedTodos(user.id),
    (await getDb()).goal.findMany({ where: { userId: user.id, archivedAt: null }, select: { id: true, title: true }, orderBy: { createdAt: "desc" } }),
  ]);
  const visible = unfinished ? todos.filter(todo => !todo.completedAt) : all ? todos : todos.filter((todo) => todo.plannedDate === selected);
  const pending = visible.filter((todo) => !todo.completedAt);
  const completed = visible.filter((todo) => todo.completedAt);
  const dateLabel = selected === today ? t("Today") : selected === tomorrow ? t("Tomorrow") : selected;
  return <AppShell active="planner" user={user}><div className="content detail-page todos-page"><Link className="back-link" href="/goals">{t("← Back to your goals & calendar")}</Link><span className="eyebrow">{t("A LITTLE INTENTION FOR YOUR DAY")}</span><h1>{t("Your to-dos.")}</h1><p className="intro">{t("Plan a few activities. Finish one small thing at a time.")}</p>
    <TodoDateNav today={today} tomorrow={tomorrow} selected={selected} all={all} unfinished={unfinished} />
    <div className="todo-layout"><section aria-labelledby="todo-heading"><div className="section-heading"><h2 id="todo-heading">{unfinished ? t("All unfinished") : all ? t("All activities") : dateLabel}</h2><span>{t("{pending} to do · {done} done", { pending: pending.length, done: completed.length })}</span></div>
      {params.error && <p role="alert" className="form-error">{t(params.error.slice(0, 200))}</p>}
      {!visible.length && <div className="todo-empty"><span aria-hidden="true">✳</span><h3>{t("A fresh space for your plans.")}</h3><p>{t(selected === tomorrow ? "Add something you’d like to do tomorrow." : "Add something you’d like to do on this day.")}</p></div>}
      {[{ label: t("To do"), entries: pending }, { label: t("Completed"), entries: completed }].map((section) => section.entries.length > 0 && <section className="todo-group" key={section.label}><h3>{section.label}</h3><ul className="todo-list">{section.entries.map((todo) => <li key={todo.id} id={`todo-${todo.id}`} className="todo-item">
        <div className="todo-row"><AsyncForm stayOnPage action={`/api/todos/${todo.id}`} className="milestone-toggle-form"><input type="hidden" name="complete" value={todo.completedAt ? "false" : "true"} /><input type="hidden" name="view" value={unfinished ? "pending" : all ? "all" : "date"} /><button className={`milestone-check ${todo.completedAt ? "is-done" : ""}`} type="submit" aria-label={`${todo.completedAt ? t("Undo") : t("Complete")}: ${todo.title}`}>{todo.completedAt ? "✓" : "○"}</button></AsyncForm><div><span className={todo.completedAt ? "completed-title" : ""}>{todo.title}</span><small className="todo-planned">{todo.plannedDate}{!todo.completedAt && todo.plannedDate < today ? t(" · Past plan") : ""}</small>{todo.notes && <p className="todo-notes">{todo.notes}</p>}{todo.subgoal && <Link className="planned-link" href={`/goals/${todo.subgoal.goalId}`}>{t("Milestone of")} {todo.subgoal.goal.title} ↗</Link>}</div></div>
        {!todo.subgoal && goals.length > 0 && <details className="link-todo"><summary>{t("Make this a goal milestone")}</summary><AsyncForm stayOnPage action={`/api/todos/${todo.id}`} className="link-todo-form"><input type="hidden" name="operation" value="link" /><input type="hidden" name="view" value={unfinished ? "pending" : all ? "all" : "date"} /><label htmlFor={`goal-${todo.id}`}>{t("Choose a goal")}</label><select id={`goal-${todo.id}`} name="goalId" required defaultValue=""><option value="" disabled>{t("Select a goal")}</option>{goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select><button className="button" type="submit">{t("Add to goal ↗")}</button></AsyncForm></details>}
      </li>)}</ul></section>)}
    </section><aside className="todo-add-card"><span className="eyebrow">{t("MAKE A LITTLE PLAN")}</span><h2>{t("Add a to-do")}</h2><AsyncForm action="/api/todos" resetOnSuccess className="auth-form goal-form"><label htmlFor="todo-title">{t("Activity")}</label><input id="todo-title" name="title" required maxLength={160} placeholder={t("What would you like to do?")} /><label htmlFor="todo-day">{t("Plan for")}</label><input key={selected} id="todo-day" name="plannedDate" type="date" required defaultValue={selected} /><label htmlFor="todo-notes">{t("Notes")}<span className="optional">{t("(optional)")}</span></label><textarea id="todo-notes" name="notes" maxLength={2000} rows={3} /><label htmlFor="todo-goal">{t("Also make it a goal milestone")}<span className="optional">{t("(optional)")}</span></label><select id="todo-goal" name="goalId" defaultValue=""><option value="">{t("Just a to-do")}</option>{goals.map((goal) => <option value={goal.id} key={goal.id}>{goal.title}</option>)}</select><p className="todo-help">{t("A linked to-do and milestone share one completion status. You can link it later, too.")}</p><button className="button" type="submit">{t("Add to-do +")}</button></AsyncForm></aside></div>
    <p className="calendar-note">{t("Plan dates use calendar days. Today and Tomorrow use Australia/Sydney.")}</p>
  </div></AppShell>;
}
