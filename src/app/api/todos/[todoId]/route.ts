import { getDb } from "@/lib/db";
import { goTo, InputError, writeContext, writeError } from "@/lib/goal-write";
import { linkTodo, setTodoComplete } from "@/lib/todos";

export async function POST(request: Request, context: { params: Promise<{ todoId: string }> }) {
  try {
    const { user, form } = await writeContext(request);
    const { todoId } = await context.params;
    const db = await getDb();
    const todo = await db.todo.findFirst({ where: { id: todoId, userId: user.id } });
    if (!todo) return new Response("To-do not found.", { status: 404 });
    if (form.get("operation") === "link") {
      if (todo.subgoalId) throw new InputError("This to-do is already linked to a goal.");
      const goalId = form.get("goalId");
      if (!goalId || !await db.goal.findFirst({ where: { id: goalId, userId: user.id, archivedAt: null } })) return new Response("Goal not found.", { status: 404 });
      if (!await linkTodo(user.id, todoId, goalId)) throw new InputError("This to-do has already been linked. Refresh to see the change.");
    } else {
      const complete = form.get("complete");
      if (complete !== "true" && complete !== "false") throw new InputError("Choose a valid completion status.");
      if (!await setTodoComplete(user.id, todoId, complete === "true")) return new Response("To-do not found.", { status: 404 });
    }
    // Refresh the current to-do view, including All or a selected date.
    const view = form.get("view");
    const suffix = view === "pending" ? "?view=pending" : view === "all" ? "?view=all" : `?date=${todo.plannedDate}`;
    return goTo(form.get("returnTo") === "/today" ? "/today" : `/todos${suffix}`, request);
  } catch (error) { return writeError(error, "/todos", request); }
}
