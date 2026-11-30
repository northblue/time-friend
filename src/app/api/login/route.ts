import { loginErrorCode } from "@/lib/login-errors";
import { POST as handleAuth } from "../auth/[...all]/route";

function back(error: string) {
  return new Response(null, { status: 303, headers: { Location: `/login?error=${error}`, "Cache-Control": "no-store" } });
}

// Progressive enhancement: HTML forms must never send credentials via GET,
// including when scripts are blocked or have not finished hydrating.
export async function POST(request: Request) {
  if (!request.headers.get("origin")) return back("origin");
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return back("invalid");
  const reader = request.body?.getReader();
  if (!reader) return back("invalid");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); return back("invalid"); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const form = new URLSearchParams(new TextDecoder().decode(bytes));
  const email = form.get("email")?.trim().toLowerCase();
  const code = form.get("code");
  const sending = form.get("operation") === "send";
  if (!email || (!sending && (!code || !/^\d{6}$/.test(code)))) return back("invalid");
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  headers.delete("content-length");
  try {
    const response = await handleAuth(new Request(new URL(sending ? "/api/auth/email-otp/send-verification-otp" : "/api/auth/sign-in/email-otp", request.url), {
      method: "POST", headers, body: JSON.stringify(sending ? { email, type: "sign-in" } : { email, otp: code }),
    }));
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { code?: string };
      return back(error.code === "TOO_MANY_ATTEMPTS" ? "limited" : response.status === 400 ? "credentials" : loginErrorCode(response.status));
    }
    if (sending) return new Response(null, { status: 303, headers: { Location: "/login?sent=1", "Cache-Control": "no-store" } });
    const resultHeaders = new Headers({ Location: "/today", "Cache-Control": "no-store" });
    for (const cookie of response.headers.getSetCookie()) resultHeaders.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers: resultHeaders });
  } catch { return back("unavailable"); }
}
