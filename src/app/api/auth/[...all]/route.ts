import { canSendCode, codeSent, parseCodeRequest } from "@/lib/email-code-request";
import { getAuth } from "@/lib/auth";
import { resolveUser } from "@/lib/auth-core";
import { getDb } from "@/lib/db";

async function handle(request: Request) {
  // Expose only the flows implemented by this release.
  const path = new URL(request.url).pathname;
  const allowed = request.method === "GET"
    ? ["/api/auth/get-session"]
    : ["/api/auth/sign-in/email-otp", "/api/auth/email-otp/send-verification-otp", "/api/auth/sign-out"];
  if (!allowed.includes(path)) return new Response("Not found", { status: 404 });
  const db = await getDb();
  const auth = await getAuth(db);
  if (path === "/api/auth/get-session" && !await resolveUser(auth, db, request.headers)) {
    return Response.json(null, { headers: { "Cache-Control": "no-store" } });
  }
  if (path === "/api/auth/sign-in/email-otp" || path === "/api/auth/email-otp/send-verification-otp") {
    const origins = auth.options.trustedOrigins;
    if (!Array.isArray(origins) || !origins.includes(request.headers.get("origin") ?? "")) return new Response(null, { status: 403 });
    try {
      const { body, email } = await parseCodeRequest(request);
      const send = path.endsWith("send-verification-otp");
      if (send ? body.type !== "sign-in" : typeof body.otp !== "string" || !/^\d{6}$/.test(body.otp)) return new Response(null, { status: 400 });
      if (send && !await canSendCode(email)) return codeSent();
      const forwarded = new Headers(request.headers); forwarded.delete("content-length");
      request = new Request(request.url, { method: "POST", headers: forwarded, body: JSON.stringify(send ? { email, type: "sign-in" } : { email, otp: body.otp }) });
    } catch (error) { if (error instanceof Response) return error; throw error; }
  }
  const response = await auth.handler(request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const GET = handle;
export const POST = handle;
