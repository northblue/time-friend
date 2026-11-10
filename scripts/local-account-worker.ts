import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../src/generated/prisma/client";

// Only launched by the local CLI. This is not an application route.
const worker = {
  async fetch(request: Request, env: CloudflareEnv) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const data: { email: string; name: string; role: string; digest: string; mode?: string } = await request.json();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !["USER", "ADMIN"].includes(data.role) || !/^\$2[aby]\$12\$/.test(data.digest)) {
      return new Response("Invalid account data", { status: 400 });
    }
    const db = new PrismaClient({ adapter: new PrismaD1(env.DB) });
    let userId: string | undefined;
    try {
      if (data.mode === "reset-password") {
        const user = await db.user.findUnique({ where: { email: data.email }, select: { id: true } });
        if (!user || !await db.account.findFirst({ where: { userId: user.id, providerId: "credential" } })) {
          return new Response("No password account exists for this email. Check the email or create a local account first.", { status: 404 });
        }
        // D1 batch is atomic; update credentials and revoke sessions together.
        await env.DB.batch([
          env.DB.prepare('UPDATE "Account" SET "password" = ?, "updatedAt" = ? WHERE "userId" = ? AND "providerId" = ?').bind(data.digest, Date.now(), user.id, "credential"),
          env.DB.prepare('DELETE FROM "Session" WHERE "userId" = ?').bind(user.id),
        ]);
        return Response.json({ updated: true });
      }
      if (await db.user.findUnique({ where: { email: data.email } })) return new Response("Account already exists. No changes made.", { status: 409 });
      userId = crypto.randomUUID();
      await db.user.create({ data: { id: userId, email: data.email, name: data.name, role: data.role } });
      try {
        await db.account.create({ data: { id: crypto.randomUUID(), userId, accountId: userId, providerId: "credential", password: data.digest } });
      } catch (error) {
        await db.user.delete({ where: { id: userId } });
        throw error;
      }
      return Response.json({ created: true });
    } finally { await db.$disconnect(); }
  },
};
export default worker;
