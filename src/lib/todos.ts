import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "./db";

export async function ownedTodos(userId: string) {
  return (await getDb()).todo.findMany({ where: { userId }, include: { subgoal: { select: { goalId: true, goal: { select: { title: true } } } } }, orderBy: [{ plannedDate: "asc" }, { createdAt: "asc" }] });
}

export async function linkTodo(userId: string, todoId: string, goalId: string) {
  const { env } = await getCloudflareContext({ async: true });
  const stepId = crypto.randomUUID();
  const now = Date.now();
  // Conditional insert and update share an atomic D1 batch. A concurrent second
  // request cannot create another milestone for an already-linked to-do.
  const result = await env.DB.batch([
    env.DB.prepare(`INSERT INTO "Subgoal" ("id","goalId","title","position","plannedDate","completedAt","createdAt","updatedAt")
      SELECT ?, ?, t."title", (SELECT COUNT(*) FROM "Subgoal" WHERE "goalId" = ?), t."plannedDate", t."completedAt", ?, ?
      FROM "Todo" t WHERE t."id" = ? AND t."userId" = ? AND t."subgoalId" IS NULL
      AND EXISTS (SELECT 1 FROM "Goal" WHERE "id" = ? AND "userId" = ? AND "archivedAt" IS NULL)`)
      .bind(stepId, goalId, goalId, now, now, todoId, userId, goalId, userId),
    env.DB.prepare(`UPDATE "Todo" SET "subgoalId" = ?, "updatedAt" = ? WHERE "id" = ? AND "userId" = ? AND "subgoalId" IS NULL
      AND EXISTS (SELECT 1 FROM "Subgoal" WHERE "id" = ?)`)
      .bind(stepId, now, todoId, userId, stepId),
  ]);
  return result[0].meta.changes > 0;
}

export async function setTodoComplete(userId: string, todoId: string, complete: boolean) {
  const { env } = await getCloudflareContext({ async: true });
  const now = Date.now();
  // COALESCE preserves the original completion day on repeated complete requests.
  const result = await env.DB.batch([
    env.DB.prepare(`UPDATE "Todo" SET "completedAt" = CASE WHEN ? THEN COALESCE("completedAt", ?) ELSE NULL END, "updatedAt" = ? WHERE "id" = ? AND "userId" = ?`)
      .bind(complete ? 1 : 0, now, now, todoId, userId),
    env.DB.prepare(`UPDATE "Subgoal" SET "completedAt" = (SELECT "completedAt" FROM "Todo" WHERE "id" = ? AND "userId" = ?), "updatedAt" = ?
      WHERE "id" IN (SELECT "subgoalId" FROM "Todo" WHERE "id" = ? AND "userId" = ?)
      AND "goalId" IN (SELECT "id" FROM "Goal" WHERE "userId" = ?)`)
      .bind(todoId, userId, now, todoId, userId, userId),
  ]);
  return result[0].meta.changes > 0;
}

export async function setMilestoneComplete(userId: string, goalId: string, stepId: string, complete: boolean) {
  const { env } = await getCloudflareContext({ async: true });
  const now = Date.now();
  const result = await env.DB.batch([
    env.DB.prepare(`UPDATE "Subgoal" SET "completedAt" = CASE WHEN ? THEN COALESCE("completedAt", ?) ELSE NULL END, "updatedAt" = ?
      WHERE "id" = ? AND "goalId" = ? AND EXISTS (SELECT 1 FROM "Goal" WHERE "id" = ? AND "userId" = ? AND "archivedAt" IS NULL)`)
      .bind(complete ? 1 : 0, now, now, stepId, goalId, goalId, userId),
    env.DB.prepare(`UPDATE "Todo" SET "completedAt" = (SELECT "completedAt" FROM "Subgoal" WHERE "id" = ?), "updatedAt" = ?
      WHERE "subgoalId" = ? AND "userId" = ?
      AND EXISTS (SELECT 1 FROM "Subgoal" s JOIN "Goal" g ON g."id" = s."goalId" WHERE s."id" = ? AND g."id" = ? AND g."userId" = ? AND g."archivedAt" IS NULL)`)
      .bind(stepId, now, stepId, userId, stepId, goalId, userId),
  ]);
  return result[0].meta.changes > 0;
}
