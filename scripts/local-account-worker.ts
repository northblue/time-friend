import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../src/generated/prisma/client";
const worker = {
  async fetch(request: Request, env: CloudflareEnv) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const data: { email: string; name: string; role: string } = await request.json();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !["USER", "ADMIN"].includes(data.role) || !data.name) return new Response("Invalid account data", { status: 400 });
    const db = new PrismaClient({ adapter: new PrismaD1(env.DB) });
    try {
      if (await db.user.findUnique({ where: { email: data.email } })) return new Response("Account already exists. No changes made.", { status: 409 });
      await db.user.create({ data: { id: crypto.randomUUID(), email: data.email, name: data.name, role: data.role } });
      return Response.json({ created: true });
    } finally { await db.$disconnect(); }
  },
};
export default worker;
