import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../src/generated/prisma/client";
import { addDays, dayInZone } from "../src/lib/calendar";
import { hashCode } from "../src/lib/email-code";
const worker = {
  async fetch(request: Request, env: CloudflareEnv) {
    const { id, remove }: { id: string; remove?: boolean } = await request.json();
    if (!/^http-test-[a-f0-9-]+$/.test(id)) return new Response(null, { status: 400 });
    const db = new PrismaClient({ adapter: new PrismaD1(env.DB) });
    const email = `${id}@example.invalid`; const other = `${id}-other@example.invalid`;
    try {
      if (remove) {
        await db.user.deleteMany({ where: { id: { in: [id, `${id}-other`] } } });
        await db.verification.deleteMany({ where: { identifier: { in: [`sign-in-otp-${email}`, `sign-in-otp-${other}`] } } });
        return Response.json({ ok: true });
      }
      const codes: Record<string, string> = {};
      for (const [userId, address] of [[id, email], [`${id}-other`, other]]) {
        await db.user.create({ data: { id: userId, email: address, name: "HTTP OTP fixture", emailVerified: true } });
        const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
        await db.verification.create({ data: { id: crypto.randomUUID(), identifier: `sign-in-otp-${address}`, value: `${await hashCode(env.AUTH_SECRET, code)}:0`, expiresAt: new Date(Date.now()+600000) } });
        codes[address] = code;
        if (address === email) {
          await db.goal.create({ data: { id: `${id}-goal`, userId, title: "Visible private test goal" } });
          // This isolated helper is never an app endpoint or deployed.

        }
      }
      const today = dayInZone(new Date(), "Australia/Sydney");
      for (const [suffix, title, plannedDate, completedAt] of [
        ["today", "Dashboard today fixture", today, null],
        ["past", "Dashboard past fixture", addDays(today,-1), null],
        ["upcoming", "Dashboard upcoming fixture", addDays(today,1), null],
        ["completed", "Dashboard completed fixture", today, new Date()],
      ] as const) await db.todo.create({ data: { id: `${id}-${suffix}`, userId: id, title, plannedDate, completedAt } });
      await db.todo.create({ data: { id: `${id}-private`, userId: `${id}-other`, title: "Other user's private dashboard task", plannedDate: today } });
      return Response.json({ email, code: codes[email], otherEmail: other, otherCode: codes[other], id, today });
    } finally { await db.$disconnect(); }
  },
};
export default worker;
