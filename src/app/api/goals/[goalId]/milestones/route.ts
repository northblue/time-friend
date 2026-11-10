import { getDb } from "@/lib/db";
import { dateField, goTo, titleField, writeContext, writeError } from "@/lib/goal-write";

export async function POST(request: Request, context: { params: Promise<{ goalId: string }> }) {
  const { goalId } = await context.params;
  try {
    const { user, form } = await writeContext(request);
    const db = await getDb();
    if (!await db.goal.findFirst({ where: { id: goalId, userId: user.id, archivedAt: null } })) return new Response("Goal not found.", { status: 404 });
    const title = titleField(form);
    const plannedDate = dateField(form, "plannedDate");
    await db.subgoal.create({ data: { goalId, title, plannedDate, position: await db.subgoal.count({ where: { goalId } }) } });
    return goTo(`/goals/${goalId}`, request);
  } catch (error) { return writeError(error, `/goals/${goalId}`, request); }
}
