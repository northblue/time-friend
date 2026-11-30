import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
export async function POST(request: Request) {
  const allowed = (await getAuth()).options.trustedOrigins;
  if (!Array.isArray(allowed) || !allowed.includes(request.headers.get("origin") ?? "")) return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length")) > 100) return new Response(null, { status: 413 });
  let locale: unknown;
  try { const data = await request.json() as { locale?: unknown }; locale = data?.locale; } catch { return new Response(null, { status: 400 }); }
  if (locale !== "en" && locale !== "zh") return new Response(null, { status: 400 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("time-friend-locale", locale, { httpOnly: true, sameSite: "lax", secure: new URL(request.url).protocol === "https:", path: "/", maxAge: 31536000 });
  return response;
}
