import { requireUser } from "@/lib/auth";
import { ownedTodos } from "@/lib/todos";
import { listMyGoals } from "@/lib/goals";
import { dayInZone } from "@/lib/calendar";
import { DASHBOARD_ZONE } from "@/lib/dashboard";
import { AppShell } from "@/components/app-shell";
import { DashboardBoard } from "@/components/dashboard-board";
export default async function TodayPage() {
  const user = await requireUser();
  const [todos, goals] = await Promise.all([ownedTodos(user.id), listMyGoals()]);
  const now = new Date(); const today = dayInZone(now, DASHBOARD_ZONE);
  return <AppShell active="today" user={user}><div className="dash-content"><DashboardBoard today={today} now={now.toISOString()} todos={todos.map(todo => ({ id: todo.id, title: todo.title, notes: todo.notes, plannedDate: todo.plannedDate, completedAt: todo.completedAt?.toISOString() ?? null, subgoal: todo.subgoal }))} goals={goals.map(goal => ({ id: goal.id, title: goal.title, subgoals: goal.subgoals.map(step => ({ completedAt: step.completedAt?.toISOString() ?? null, todo: step.todo })) }))}/></div></AppShell>;
}
