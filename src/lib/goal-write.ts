import "server-only";
import { getAuth, getCurrentUser } from "./auth";
import { validDay } from "./calendar";

export class InputError extends Error {}

export async function writeContext(request: Request) {
  const auth = await getAuth();
  const allowed = auth.options.trustedOrigins;
  const origin = request.headers.get("origin");
  if (!origin || !Array.isArray(allowed) || !allowed.includes(origin)) throw new Response("Request origin is not allowed.", { status: 403 });
  const user = await getCurrentUser();
  if (!user) throw new Response("Sign in to continue.", { status: 401 });
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) throw new Response("Unsupported form type.", { status: 415 });
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("Enter the required fields.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) { await reader.cancel(); throw new InputError("The form is too large."); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return { user, form: new URLSearchParams(new TextDecoder().decode(bytes)) };
}

export function titleField(form: URLSearchParams) {
  const title = form.get("title")?.trim() ?? "";
  if (!title || title.length > 160) throw new InputError("Use a title between 1 and 160 characters.");
  return title;
}
export function dateField(form: URLSearchParams, key: string) {
  const date = form.get(key) || null;
  if (date && !validDay(date)) throw new InputError("Enter a valid date.");
  return date;
}
export function goTo(path: string, request?: Request) {
  if (request?.headers.get("accept")?.includes("application/json")) return Response.json({ redirectTo: path }, { headers: { "Cache-Control": "no-store" } });
  return new Response(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store" } });
}
export function writeError(error: unknown, path: string, request?: Request) {
  const json = request?.headers.get("accept")?.includes("application/json");
  if (error instanceof Response) return error;
  if (error instanceof InputError) return json ? Response.json({ error: error.message }, { status: 400, headers: { "Cache-Control": "no-store" } }) : goTo(`${path}?error=${encodeURIComponent(error.message)}`);
  console.error("Goal write failed", { error: error instanceof Error ? error.name : "UnknownError" });
  if (json) return Response.json({ error: "Couldn’t save your changes. Please try again." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  return goTo(`${path}?error=${encodeURIComponent("Couldn’t save your changes. Please try again.")}`);
}
