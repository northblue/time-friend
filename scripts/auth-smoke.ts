import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../src/generated/prisma/client";
import { reserveCodeSend } from "../src/lib/email-code-throttle";
import { hashCode } from "../src/lib/email-code";
import { createAuth, resolveUser } from "../src/lib/auth-core";

const worker = {
  async fetch(_request: Request, env: CloudflareEnv) {
    const db = new PrismaClient({ adapter: new PrismaD1(env.DB) });
    const id = `otp-test-${crypto.randomUUID()}`; const email = `${id}@example.invalid`;
    const secret = "test-only-secret-not-used-by-production-123456789";
    const captured = new Map<string, string>(); const checks: string[] = []; let counter = 0;
    const auth = createAuth(db, { secret, baseURL: "https://auth-test.invalid", sendCode: async (email, code) => { captured.set(email, code); } });
    const call = (path: string, body?: object, cookie?: string) => auth.handler(new Request(`https://auth-test.invalid/api/auth/${path}`, {
      method: body ? "POST" : "GET", headers: { "content-type": "application/json", origin: "https://auth-test.invalid", "cf-connecting-ip": `192.0.2.${++counter}`, ...(cookie ? { cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
    }));
    const ensure = (condition: unknown, label: string) => { if (!condition) throw new Error(label); checks.push(label); };
    const send = () => call("email-otp/send-verification-otp", { email, type: "sign-in" });
    const verify = (otp: string) => call("sign-in/email-otp", { email, otp });
    try {
      await db.user.create({ data: { id, email, name: "Temporary OTP verification" } });
      const now = Date.now();
      const reservations = await Promise.all([reserveCodeSend(env.DB, secret, email, now), reserveCodeSend(env.DB, secret, email, now)]);
      ensure(reservations.filter(Boolean).length === 1, "Concurrent code sends respect the cooldown");
      for (let i=1;i<5;i++) ensure(await reserveCodeSend(env.DB, secret, email, now+i*60001), "Hourly reservation allowed within limit");
      ensure(!await reserveCodeSend(env.DB, secret, email, now+5*60001), "At most five code sends per hour");

      ensure((await call("sign-in/email", { email, password: "legacy-password" })).status !== 200, "Password login disabled");
      ensure((await send()).ok && /^\d{6}$/.test(captured.get(email) ?? ""), "Six-digit email code issued");
      const first = captured.get(email)!;
      const rows = await db.verification.findMany({ where: { identifier: `sign-in-otp-${email}` } });
      ensure(rows.length > 0 && rows.every(row => !row.value.includes(first)), "Codes are not stored in plaintext");
      const success = await verify(first);
      ensure(success.ok, "Existing unverified account signs in without registration");
      const setCookies = success.headers.getSetCookie();
      const cookie = setCookies.map(value => value.split(";")[0]).join("; ");
      ensure(setCookies.some(value => /Max-Age=2592000/i.test(value)), "Persistent session cookie lasts 30 days");
      const storedSession = await db.session.findFirst({ where: { userId: id }, orderBy: { createdAt: "desc" } });
      const remaining = (storedSession?.expiresAt.getTime() ?? 0) - Date.now();
      ensure(remaining > 29 * 86400000 && remaining <= 30 * 86400000, "Database session lasts 30 days");
      ensure(Boolean(cookie) && (await resolveUser(auth, db, new Headers({ cookie })))?.id === id, "Secure database session resolves the existing user");
      ensure(!(await verify(first)).ok, "Used code cannot be replayed");
      await send(); const second = captured.get(email)!;
      const concurrent = await Promise.all([verify(second), verify(second)]);
      ensure(concurrent.filter(response => response.ok).length === 1, "Concurrent redemption succeeds exactly once");
      await send();
      await db.verification.updateMany({ where: { identifier: `sign-in-otp-${email}` }, data: { expiresAt: new Date(Date.now()-1000) } });
      ensure(!(await verify(captured.get(email)!)).ok, "Expired code rejected");
      await send(); const current = captured.get(email)!;
      const wrong = current === "000000" ? "111111" : "000000";
      for (let i=0;i<5;i++) await verify(wrong);
      ensure(!(await verify(current)).ok, "Code locked after five failed attempts");
      await db.user.update({ where: { id }, data: { status: "DISABLED" } });
      ensure(await resolveUser(auth, db, new Headers({ cookie })) === null, "Disabled account loses session access");
      captured.delete(email); await send();
      ensure(!captured.has(email), "Disabled account receives no email");
      const unknown = `${id}-unknown@example.invalid`;
      await call("email-otp/send-verification-otp", { email: unknown, type: "sign-in" });
      ensure(!captured.has(unknown) && !await db.user.findUnique({ where: { email: unknown } }), "Unknown accounts are not created or emailed");
      return Response.json({ ok: true, checks });
    } catch (error) { return Response.json({ ok: false, error: error instanceof Error ? error.message : "Unknown error", checks }, { status: 500 }); }
    finally {
      await db.user.deleteMany({ where: { id } });
      await db.verification.deleteMany({ where: { identifier: { in: [`sign-in-otp-${email}`, `sign-in-otp-${id}-unknown@example.invalid`, `revoke-unproven-account-access:${id}`] } } });
      const sendKey = await hashCode(secret, `send:${email}`);
      await db.rateLimit.deleteMany({ where: { key: { in: [`email-code:cooldown:${sendKey}`, `email-code:hour:${sendKey}`] } } });
      await db.$disconnect();
    }
  },
};
export default worker;
