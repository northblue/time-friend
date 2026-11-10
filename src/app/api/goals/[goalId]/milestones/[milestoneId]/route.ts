import { setMilestoneComplete } from "@/lib/todos";
import { goTo, InputError, writeContext, writeError } from "@/lib/goal-write";

export async function POST(request: Request, context: { params: Promise<{ goalId: string; milestoneId: string }> }) {
  const { goalId, milestoneId } = await context.params;
  try {
    const { user, form } = await writeContext(request);
    const complete = form.get("complete");
    if (complete !== "true" && complete !== "false") throw new InputError("Choose a valid milestone status.");
    if (!await setMilestoneComplete(user.id, goalId, milestoneId, complete === "true")) return new Response("Milestone not found.", { status: 404 });
    return goTo(`/goals/${goalId}`, request);
  } catch (error) { return writeError(error, `/goals/${goalId}`, request); }
}
