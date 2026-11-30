import { addDays, dayInZone } from "./calendar.ts";
export const DASHBOARD_ZONE = "Australia/Sydney";
export type DashboardTodo = {
  id: string; title: string; notes: string | null; plannedDate: string; completedAt: string | null;
  subgoal: { goalId: string; goal: { title: string } } | null;
};
export function dashboardGroups<T extends DashboardTodo>(todos: T[], today: string) {
  const weekEnd = addDays(today, 7); const weekStart = addDays(today, -6);
  const pending = todos.filter(todo => !todo.completedAt);
  const recent = todos.filter(todo => {
    if (!todo.completedAt) return false;
    const day = dayInZone(new Date(todo.completedAt), DASHBOARD_ZONE);
    return day >= weekStart && day <= today;
  }).sort((a,b) => b.completedAt!.localeCompare(a.completedAt!) || a.id.localeCompare(b.id));
  return {
    today: pending.filter(todo => todo.plannedDate === today),
    overdue: pending.filter(todo => todo.plannedDate < today).sort((a,b) => a.plannedDate.localeCompare(b.plannedDate)),
    upcoming: pending.filter(todo => todo.plannedDate > today && todo.plannedDate <= weekEnd).sort((a,b) => a.plannedDate.localeCompare(b.plannedDate)),
    recent,
    doneToday: recent.filter(todo => dayInZone(new Date(todo.completedAt!), DASHBOARD_ZONE) === today).length,
  };
}
