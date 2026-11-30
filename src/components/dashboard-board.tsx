"use client";
import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addDays } from "@/lib/calendar";
import { dashboardGroups, DASHBOARD_ZONE, type DashboardTodo } from "@/lib/dashboard";
import { useLocale, useTranslations } from "./language-provider";
import { AsyncForm } from "./async-form";
import { AppIcon } from "./app-icon";
import { CreateGoal } from "./create-goal";
type Goal = { id: string; title: string; subgoals: { completedAt: string | null; todo: { id: string } | null }[] };
export function DashboardBoard({ todos, goals, today, now }: { todos: DashboardTodo[]; goals: Goal[]; today: string; now: string }) {
  const t = useTranslations(); const locale = useLocale(); const router = useRouter();
  const [items, change] = useOptimistic(todos, (current, update: { id: string; completedAt: string | null }) => current.map(todo => todo.id === update.id ? { ...todo, completedAt: update.completedAt } : todo));
  const [, startTransition] = useTransition(); const locks = useRef(new Set<string>());
  const [busy, setBusy] = useState<string[]>([]); const [error, setError] = useState("");
  const [grouped, setGrouped] = useState(false);
  const groups = dashboardGroups(items, today);
  const dateFormat = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en", { month: "short", day: "numeric", timeZone: DASHBOARD_ZONE });
  const dayLabel = (day: string) => dateFormat.format(new Date(`${day}T12:00:00Z`));
  const completionLabel = (stamp: string) => new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: DASHBOARD_ZONE }).format(new Date(stamp));
  function toggle(todo: DashboardTodo) {
    if (locks.current.has(todo.id)) return;
    locks.current.add(todo.id); setBusy(current => [...current, todo.id]); setError("");
    startTransition(async () => {
      change({ id: todo.id, completedAt: todo.completedAt ? null : new Date().toISOString() });
      try {
        const response = await fetch(`/api/todos/${todo.id}`, { method: "POST", credentials: "same-origin", headers: { Accept: "application/json" }, body: new URLSearchParams({ complete: todo.completedAt ? "false" : "true", returnTo: "/today" }) });
        if (!response.ok) throw new Error(response.status === 401 ? "Your session has expired. Sign in again to save your changes." : "Couldn't save your changes. Please try again.");
        startTransition(() => router.refresh());
      } catch (failure) { setError(failure instanceof Error ? failure.message : "Couldn't save your changes. Please try again."); }
      finally { locks.current.delete(todo.id); setBusy(current => current.filter(id => id !== todo.id)); }
    });
  }
  const task = (todo: DashboardTodo, completed = false) => <li key={todo.id} className={`dash-task ${todo.completedAt ? "dash-task-done" : ""}`} data-todo-id={todo.id}>
    <button type="button" className="dash-check" role="checkbox" aria-checked={!!todo.completedAt} aria-label={`${t(todo.completedAt ? "Undo" : "Complete")}: ${todo.title}`} disabled={busy.includes(todo.id)} onClick={() => toggle(todo)}>{todo.completedAt && <AppIcon name="check"/>}</button>
    <details className="dash-task-detail"><summary><span className="dash-task-title">{todo.title}</span><span className="dash-task-meta"><span>{todo.subgoal?.goal.title ?? t("Personal")}</span><span>·</span>{completed && todo.completedAt ? <time dateTime={todo.completedAt}>{completionLabel(todo.completedAt)}</time> : <time data-soon={todo.plannedDate > today && todo.plannedDate <= addDays(today,2) ? "true" : undefined} dateTime={todo.plannedDate}>{todo.plannedDate === today ? t("Today") : dayLabel(todo.plannedDate)}</time>}</span></summary><div className="dash-task-notes">{todo.notes && <p>{todo.notes}</p>}<Link href={`/todos?date=${todo.plannedDate}#todo-${todo.id}`}>{t("Open in Planner")}</Link>{todo.subgoal && <Link href={`/goals/${todo.subgoal.goalId}`}>{t("View goal")}</Link>}</div></details>
  </li>;
  const recentGroups = new Map<string, { title: string; items: DashboardTodo[] }>();
  for (const todo of groups.recent) { const key = todo.subgoal?.goalId ?? "personal"; if (!recentGroups.has(key)) recentGroups.set(key, { title: todo.subgoal?.goal.title ?? t("Personal"), items: [] }); recentGroups.get(key)!.items.push(todo); }
  const goalStates = goals.map(goal => { const done = goal.subgoals.filter(step => step.todo ? !!items.find(todo => todo.id === step.todo!.id)?.completedAt : !!step.completedAt).length; return { ...goal, done, total: goal.subgoals.length }; }).filter(goal => !goal.total || goal.done < goal.total);
  return <>
    <header className="dash-heading"><div><p className="dash-date">{new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en", { weekday: "long", month: "long", day: "numeric", timeZone: DASHBOARD_ZONE }).format(new Date(now))}</p><h1>{t("Today")}<span>.</span></h1><p>{t("One thing at a time. Make today count.")}</p></div><a className="dash-primary" href="#quick-task"><AppIcon name="plus"/>{t("Add task")}</a></header>
    <div className="dash-stats" aria-label={t("Daily overview")}><div><span className="dash-stat-icon"><AppIcon name="today"/></span><div><strong>{groups.today.length}</strong><span>{t("Left today")}</span></div></div><div><span className="dash-stat-icon"><AppIcon name="check"/></span><div><strong>{groups.doneToday}</strong><span>{t("Completed today")}</span></div></div><div><span className="dash-stat-icon"><AppIcon name="planner"/></span><div><strong>{groups.upcoming.length}</strong><span>{t("Next 7 days")}</span></div></div></div>
    {error && <p role="alert" className="dash-error">{t(error)} {t("Your change was rolled back. Please try again.")}</p>}
    <div className="dash-grid"><div className="dash-primary-column"><section className="dash-card" aria-labelledby="today-title"><header className="dash-card-heading"><div><span className="dash-kicker">{t("YOUR NEXT SMALL STEPS")}</span><h2 id="today-title">{t("Today's tasks")} <span>{groups.today.length}</span></h2></div><Link href="/todos?view=pending">{t("All unfinished")}</Link></header>
      {groups.today.length ? <ul className="dash-task-list">{groups.today.map(todo => task(todo))}</ul> : <div className="dash-empty"><span className="dash-empty-symbol"><AppIcon name="check"/></span><h3>{t("A little room in your day.")}</h3><p>{t("Add a task below, or enjoy what you’ve already finished.")}</p></div>}
      <div id="quick-task" className="dash-quick"><AsyncForm action="/api/todos" stayOnPage resetOnSuccess className="dash-quick-form"><input type="hidden" name="plannedDate" value={today}/><input type="hidden" name="returnTo" value="/today"/><label className="dash-sr-only" htmlFor="quick-title">{t("Task name")}</label><div className="dash-quick-entry"><AppIcon name="plus"/><input id="quick-title" name="title" required maxLength={160} placeholder={t("What's one thing you want to do?")}/><button type="submit">{t("Add")}</button></div><label className="dash-sr-only" htmlFor="quick-goal">{t("Choose a goal")}</label><select id="quick-goal" name="goalId" defaultValue=""><option value="">{t("Personal · no project")}</option>{goals.map(goal => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></AsyncForm></div>
      {groups.overdue.length > 0 && <details className="dash-overdue" open><summary>{t("{count} past plans to revisit", { count: groups.overdue.length })}</summary><ul className="dash-task-list">{groups.overdue.map(todo => task(todo))}</ul></details>}
    </section>
    <section className="dash-card" aria-labelledby="upcoming-title"><header className="dash-card-heading"><div><span className="dash-kicker">{t("A LITTLE LOOK AHEAD")}</span><h2 id="upcoming-title">{t("Upcoming")} <span>{groups.upcoming.length}</span></h2></div><Link href="/todos?view=all">{t("View planner")}</Link></header><p className="dash-section-note">{t("Next 7 days · ordered by planned date")}</p>{groups.upcoming.length ? <ul className="dash-task-list">{groups.upcoming.map(todo => task(todo))}</ul> : <p className="dash-inline-empty">{t("Nothing planned yet. Give your next week some room.")}</p>}</section>
    </div><div className="dash-secondary-column"><section className="dash-card" aria-labelledby="completed-title"><header className="dash-card-heading"><div><span className="dash-kicker">{t("LOOK HOW FAR YOU'VE COME")}</span><h2 id="completed-title">{t("Recently completed")}</h2></div><span className="dash-count">{groups.recent.length}</span></header><div className="dash-completed-toolbar"><span>{t("Last 7 days")}</span><label><input type="checkbox" checked={grouped} onChange={event => setGrouped(event.target.checked)}/>{t("Group by project")}</label></div>
      {groups.recent.length ? grouped ? [...recentGroups].map(([key, group]) => <div key={key} className="dash-completed-group"><h3>{group.title}</h3><ul className="dash-task-list">{group.items.map(todo => task(todo, true))}</ul></div>) : <ul className="dash-task-list">{groups.recent.map(todo => task(todo, true))}</ul> : <p className="dash-inline-empty">{t("Your small wins will find a home here.")}</p>}
    </section><section className="dash-card" aria-labelledby="dash-goals-title"><header className="dash-card-heading"><div><span className="dash-kicker">{t("KEEP THE BIG PICTURE")}</span><h2 id="dash-goals-title">{t("Active goals")}</h2></div><Link href="/goals">{t("View all")}</Link></header>{goalStates.length ? <ul className="dash-goals-list">{goalStates.slice(0,4).map(goal => <li key={goal.id}><Link href={`/goals/${goal.id}`}>{goal.title}</Link><div><span>{t("{done} / {total} steps", { done: goal.done, total: goal.total })}</span><strong>{goal.total ? Math.round(goal.done/goal.total*100) : 0}%</strong></div><progress aria-label={`${goal.title} ${t("progress")}`} value={goal.done} max={goal.total || 1}/></li>)}</ul> : <p className="dash-inline-empty">{t("A new direction starts with a small intention.")}</p>}<CreateGoal className="dash-outline">{t("Create goal")}</CreateGoal></section>
    <p className="dash-footnote">{t("Small steps. Meaningful progress.")}<br/>{t("Calendar days use Australia/Sydney.")}</p></div></div>
  </>;
}
