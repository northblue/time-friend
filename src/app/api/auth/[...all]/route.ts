import { getAuth } from "@/lib/auth";
import { resolveUser } from "@/lib/auth-core";
import { getDb } from "@/lib/db";

async function handle(request: Request) {
  // Expose only the flows implemented by this release.
  const path = new URL(request.url).pathname;
  const allowed = request.method === "GET"
    ? ["/api/auth/get-session"]
    : ["/api/auth/sign-in/email", "/api/auth/sign-out"];
  if (!allowed.includes(path)) return new Response("Not found", { status: 404 });
  const auth = await getAuth();
  if (path === "/api/auth/get-session" && !await resolveUser(auth, await getDb(), request.headers)) {
    return Response.json(null, { headers: { "Cache-Control": "no-store" } });
  }
  const response = await auth.handler(request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const GET = handle;
export const POST = handle;
