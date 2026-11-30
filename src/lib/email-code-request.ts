import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { reserveCodeSend } from "./email-code-throttle";
import { normalizeEmail, validEmail } from "./email-code";
export const codeSent = () => Response.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
export async function parseCodeRequest(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new Response(null, { status: 415 });
  const reader = request.body?.getReader();
  if (!reader) throw new Response(null, { status: 400 });
  let size = 0; const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 2048) { await reader.cancel(); throw new Response(null, { status: 413 }); }
    chunks.push(value);
  }
  const buffer = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.byteLength; }
  let body: Record<string, unknown>;
  try { body = JSON.parse(new TextDecoder().decode(buffer)); } catch { throw new Response(null, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Response(null, { status: 400 });
  const email = normalizeEmail(typeof body.email === "string" ? body.email : "");
  if (!validEmail(email)) throw Response.json({ error: "Enter a valid email address." }, { status: 400 });
  return { body, email };
}
export async function canSendCode(email: string) {
  const { env } = await getCloudflareContext({ async: true });
  return reserveCodeSend(env.DB, env.AUTH_SECRET, email);
}
