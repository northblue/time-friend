import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/db";
import { dateField, goTo, InputError, titleField, writeContext, writeError } from "@/lib/goal-write";

export async function POST(request: Request) {
  try {
    const { user, form } = await writeContext(request);
    const title = titleField(form);
    const plannedDate = dateField(form, "plannedDate");
    if (!plannedDate) throw new InputError("Choose a day for this to-do.");
    const notes = form.get("notes")?.trim() || null;
    if (notes && notes.length > 2000) throw new InputError("Keep notes under 2,000 characters.");
    const goalId = form.get("goalId") || null;
    const db = await getDb();
    if (goalId && !await db.goal.findFirst({ where: { id: goalId, userId: user.id, archivedAt: null } })) return new Response("Goal not found.", { status: 404 });
    const id = crypto.randomUUID();
    const stepId = goalId ? crypto.randomUUID() : null;
    const { env } = await getCloudflareContext({ async: true });
    const now = Date.now();
    const statements: D1PreparedStatement[] = [];
    if (goalId && stepId) statements.push(env.DB.prepare(`INSERT INTO "Subgoal" ("id","goalId","title","position","plannedDate","createdAt","updatedAt") VALUES (?,?,?,(SELECT COUNT(*) FROM "Subgoal" WHERE "goalId"=?),?,?,?)`).bind(stepId, goalId, title, goalId, plannedDate, now, now));
    statements.push(env.DB.prepare(`INSERT INTO "Todo" ("id","userId","title","notes","plannedDate","subgoalId","createdAt","updatedAt") VALUES (?,?,?,?,?,?,?,?)`).bind(id, user.id, title, notes, plannedDate, stepId, now, now));
    await env.DB.batch(statements);
    return goTo(form.get("returnTo") === "/today" ? "/today" : `/todos?date=${plannedDate}`, request);
  } catch (error) { return writeError(error, "/todos", request); }
}
