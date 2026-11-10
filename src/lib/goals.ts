import "server-only";
import { requireUser } from "./auth";
import { getDb } from "./db";

export async function listMyGoals() {
  const user = await requireUser();
  const db = await getDb();
  return db.goal.findMany({
    where: { userId: user.id, archivedAt: null },
    select: { id: true, title: true, horizon: true, targetDate: true, subgoals: { select: { id: true, title: true, plannedDate: true, completedAt: true, todo: { select: { id: true } } } } },
    orderBy: { createdAt: "desc" },
  });
}
