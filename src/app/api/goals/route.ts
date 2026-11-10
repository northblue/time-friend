import { getDb } from "@/lib/db";
import { dateField, goTo, InputError, titleField, writeContext, writeError } from "@/lib/goal-write";

export async function POST(request: Request) {
  try {
    const { user, form } = await writeContext(request);
    const title = titleField(form);
    const horizon = form.get("horizon");
    const description = form.get("description")?.trim() || null;
    if (!["SHORT_TERM", "LONG_TERM"].includes(horizon ?? "")) throw new InputError("Choose short term or long term.");
    if (description && description.length > 2000) throw new InputError("Keep the description under 2,000 characters.");
    const goal = await (await getDb()).goal.create({ data: { userId: user.id, title, horizon: horizon!, description, targetDate: dateField(form, "targetDate") } });
    return goTo(`/goals/${goal.id}`, request);
  } catch (error) { return writeError(error, "/goals/new", request); }
}
