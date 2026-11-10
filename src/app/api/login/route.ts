import { getAuth } from "@/lib/auth";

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
  const password = form.get("password");
  if (!email || !password) return back("invalid");
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  headers.delete("content-length");
  try {
    const response = await (await getAuth()).handler(new Request(new URL("/api/auth/sign-in/email", request.url), {
      method: "POST", headers, body: JSON.stringify({ email, password }),
    }));
    if (!response.ok) return back(response.status === 429 ? "limited" : response.status === 403 ? "origin" : "credentials");
    const resultHeaders = new Headers({ Location: "/goals", "Cache-Control": "no-store" });
    for (const cookie of response.headers.getSetCookie()) resultHeaders.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers: resultHeaders });
  } catch { return back("unavailable"); }
}
