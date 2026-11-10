import { getTranslations } from "@/lib/i18n/server";
import Link from "next/link";
import { AsyncForm } from "@/components/async-form";
import { requireUser } from "@/lib/auth";
import { listMyGoals } from "@/lib/goals";
import { SignOut } from "@/components/sign-out";
import { ActivityCalendar } from "@/components/activity-calendar";
import { CreateGoal } from "@/components/create-goal";
import { dayInZone, validDay } from "@/lib/calendar";
import { ownedTodos } from "@/lib/todos";

export default async function GoalsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const t = await getTranslations();
  const user = await requireUser();
  const goals = await listMyGoals();
  const todos = await ownedTodos(user.id);
  const { date } = await searchParams;
  const initialDay = dayInZone(new Date(), "Australia/Sydney");
  const selectedDay = date && validDay(date) ? date : null;
  const steps = [
    ...goals.flatMap((goal) => goal.subgoals.filter((step) => !step.todo).map((step) => ({ id: step.id, title: step.title, href: `/goals/${goal.id}`, contextLabel: goal.title, plannedDate: step.plannedDate, completedAt: step.completedAt?.toISOString() ?? null }))),
    ...todos.map((todo) => ({ id: todo.id, title: todo.title, href: `/todos?date=${todo.plannedDate}#todo-${todo.id}`, contextLabel: todo.subgoal ? `${t("To-do")} · ${todo.subgoal.goal.title}` : t("To-do"), plannedDate: todo.plannedDate, completedAt: todo.completedAt?.toISOString() ?? null })),
  ];
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link className="brand" href="/goals"><span className="brand-mark">t.</span>time friend<span className="brand-dot">●</span></Link>
        <p className="sidebar-caption">{t("A LITTLE BETTER, EVERY DAY")}</p>
        <nav aria-label={t("Main navigation")}><Link href="/goals" aria-current="page"><span aria-hidden="true">↗</span> {t("Goals")}<span className="nav-count">{goals.length}</span></Link><Link className="todo-nav-link" href="/todos"><span aria-hidden="true">✓</span> {t("To-dos")}<span className="nav-count">{todos.filter((todo) => !todo.completedAt).length}</span></Link></nav>
        <div className="sidebar-note"><span className="sprout" aria-hidden="true">✳</span><p>{t("Good things")}<br />{t("take a little time.")}</p><span>{t("Give yourself room to grow.")}</span></div>
        <div className="workspace-label"><span className="avatar">{(user.name || user.email).slice(0, 2).toUpperCase()}</span><div>{user.name || user.email}<small>{user.role === "ADMIN" ? t("Administrator") : t("Personal workspace")}</small></div></div>
      </aside>
      <main id="main-content">
        <header className="topbar"><span>{t("Your space to grow")}</span><SignOut /></header>
        <div className="content">
          <div className="eyebrow"><span /> {t("SMALL STEPS. MEANINGFUL PROGRESS.")}</div>
          <div className="page-heading"><div><h1>{t("Make time for")}<br /><em>{t("what matters.")}</em></h1><p>{t("A place for the things you want to become.")}<br />{t("Start with a direction. Find your next small step.")}</p></div><div className="orbit" aria-hidden="true"><span>✳</span><i /><b>GROW AT YOUR OWN PACE</b></div></div>
          <section aria-labelledby="goals-heading" className="goals-section">
            <div className="section-heading"><h2 id="goals-heading">{t("Your goals & projects")}<span>{String(goals.length).padStart(2, "0")}</span></h2><CreateGoal>{t("Create goal +")}</CreateGoal></div>
            {goals.length > 0 ? <div className="goal-list">{goals.map((goal) => {
              const done = goal.subgoals.filter((step) => step.completedAt !== null).length;
              const total = goal.subgoals.length;
              return <article key={goal.id} className="goal-card"><span className="eyebrow">{goal.horizon === "SHORT_TERM" ? t("SHORT TERM") : t("LONG TERM")}</span><h3><Link href={`/goals/${goal.id}`}>{goal.title} ↗</Link></h3><p>{total ? `${t("{done} of {total} milestones complete", { done, total })} · ${Math.round(done / total * 100)}%` : t("No milestones yet")}</p><progress aria-label={`${goal.title} ${t("progress")}`} value={done} max={total || 1} />
                <ul className="project-tasks">{goal.subgoals.filter((step) => !step.completedAt).slice(0, 3).map((step) => <li key={step.id}><AsyncForm stayOnPage action={`/api/goals/${goal.id}/milestones/${step.id}`}><input type="hidden" name="complete" value="true" /><button type="submit" className="milestone-check" aria-label={`${t("Complete")}: ${step.title}`}>○</button></AsyncForm><span>{step.title}</span></li>)}</ul>
                {total > 0 && <Link className="planned-link" href={`/goals/${goal.id}`}>{t("View all {total} subtasks ↗", { total })}</Link>}
                <details className="project-capture"><summary>{t("Add an idea or subtask +")}</summary><AsyncForm stayOnPage resetOnSuccess action={`/api/goals/${goal.id}/milestones`} className="auth-form"><label htmlFor={`task-${goal.id}`}>{t("Idea or next step")}</label><input id={`task-${goal.id}`} name="title" required maxLength={160} placeholder={t("Capture a thought for this project")} /><label htmlFor={`day-${goal.id}`}>{t("Plan for a day (optional)")}</label><input id={`day-${goal.id}`} type="date" name="plannedDate" /><button className="button" type="submit">{t("Add subtask +")}</button></AsyncForm></details>
              </article>;
            })}</div> :
            <div className="empty-state"><div className="seed-icon" aria-hidden="true">↗</div><span className="eyebrow">{t("ROOM FOR SOMETHING GOOD")}</span><h3>{t("Big things begin")}<br />{t("with one small intention.")}</h3><p>{t("What would you like to work toward?")}<br />{t("Your first goal will find a home here.")}</p><CreateGoal>{t("Create your first goal ↗")}</CreateGoal></div>}
          </section>
          <ActivityCalendar steps={steps} initialDay={initialDay} selectedDay={selectedDay} />
          <footer>TIME FRIEND <span>{t("Be a friend to your future self.")}</span></footer>
        </div>
      </main>
    </div>
  );
}
