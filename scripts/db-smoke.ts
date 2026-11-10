import assert from "node:assert/strict";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../src/generated/prisma/client.ts";

// Test-only local Worker; never included in the application entrypoint.
const worker = {
async fetch(_request: Request, env: CloudflareEnv) {
const db = new PrismaClient({ adapter: new PrismaD1(env.DB) });
const id = crypto.randomUUID();
try {
  await db.user.create({ data: { id, email: `smoke-${id}@example.invalid` } });
  const goal = await db.goal.create({
    data: { userId: id, title: "Local persistence check", subgoals: {
      create: [{ title: "First step", position: 0 }, { title: "Second step", position: 1 }],
    } },
    include: { subgoals: { orderBy: { position: "asc" } } },
  });
  await db.subgoal.update({ where: { id: goal.subgoals[0].id }, data: { completedAt: new Date() } });
  const saved = await db.goal.findFirstOrThrow({ where: { id: goal.id, userId: id }, include: { subgoals: true } });
  assert.equal(saved.subgoals.length, 2);
  assert.equal(saved.subgoals.filter((item) => item.completedAt !== null).length, 1);
  assert.equal(await db.goal.count({ where: { id: goal.id, userId: "another-user" } }), 0);
  await db.subgoal.update({ where: { id: goal.subgoals[0].id }, data: { completedAt: null } });
  assert.equal(await db.subgoal.count({ where: { goalId: goal.id, completedAt: { not: null } } }), 0);
  return Response.json({ ok: true, checks: ["create", "read", "complete", "undo", "owner-filter"] });
} finally {
  try {
    await db.user.deleteMany({ where: { id } });
  } finally {
    await db.$disconnect();
  }
}
},
};
export default worker;
