import assert from "node:assert/strict";
import { hash } from "bcryptjs";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../src/generated/prisma/client";
import { createAuth, resolveUser } from "../src/lib/auth-core";
import localAccountWorker from "./local-account-worker";

const worker = {
  async fetch(_request: Request, env: CloudflareEnv) {
    const db = new PrismaClient({ adapter: new PrismaD1(env.DB) });
    // Disposable fixtures for the actual Next.js HTTP integration test.
    // This helper Worker is never an application route or deployed entrypoint.
    if (new URL(_request.url).pathname === "/fixture" && _request.method === "POST") {
      const input: { id: string; remove?: boolean; otherLogin?: boolean } = await _request.json();
      if (!/^http-test-[a-f0-9-]+$/.test(input.id)) return new Response(null, { status: 400 });
      try {
        if (input.remove) {
          await db.user.deleteMany({ where: { id: { in: [input.id, input.id + "-other"] } } });
          return Response.json({ ok: true });
        }
        const password = crypto.randomUUID();
        await db.user.create({ data: { id: input.id, email: `${input.id}@example.invalid`, name: "HTTP Test", role: "ADMIN" } });
        await db.account.create({ data: { id: crypto.randomUUID(), userId: input.id, accountId: input.id, providerId: "credential", password: await hash(password, 12) } });
        await db.goal.create({ data: { userId: input.id, title: "Visible private test goal" } });
        await db.user.create({ data: { id: input.id + "-other", email: `${input.id}-other@example.invalid`, name: "Other user" } });
        if (input.otherLogin) await db.account.create({ data: { id: crypto.randomUUID(), userId: input.id + "-other", accountId: input.id + "-other", providerId: "credential", password: await hash(password, 12) } });
        await db.goal.create({ data: { userId: input.id + "-other", title: "Other users hidden test goal" } });
        return Response.json({ email: `${input.id}@example.invalid`, password });
      } finally { await db.$disconnect(); }
    }
    const prefix = crypto.randomUUID();
    const ids = [prefix + "-a", prefix + "-b"];
    const baseURL = "http://localhost:8787";
    const auth = createAuth(db, { secret: crypto.randomUUID() + crypto.randomUUID(), baseURL });
    const password = crypto.randomUUID();
    const checks: string[] = [];
    const call = (path: string, body?: object, cookie?: string, origin = baseURL, ip = "192.0.2.11") => auth.handler(new Request(`${baseURL}/api/auth/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Origin: origin, "cf-connecting-ip": ip, ...(cookie ? { Cookie: cookie } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }));
    try {
      const digest = await hash(password, 12);
      for (const [index, id] of ids.entries()) {
        const email = `${id}@example.invalid`;
        const response = await localAccountWorker.fetch(new Request("http://localhost/", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, name: `Test ${index}`, role: index === 0 ? "ADMIN" : "USER", digest }),
        }), env);
        assert.equal(response.status, 200);
        const saved = await db.user.findUniqueOrThrow({ where: { email } });
        // Keep the test IDs deterministic for the subsequent assertions and cleanup.
        await db.user.update({ where: { id: saved.id }, data: { id } });
        // Foreign key ON UPDATE CASCADE also updates Account.userId.
        await db.account.updateMany({ where: { userId: id }, data: { accountId: id } });
        await db.goal.create({ data: { userId: id, title: `Private goal ${index}` } });
      }
      checks.push("controlled local USER and ADMIN creation");
      assert.equal(await resolveUser(auth, db, new Headers()), null);
      checks.push("anonymous denied");
      const bad = await call("sign-in/email", { email: `${ids[0]}@example.invalid`, password: "wrong-password" });
      assert.equal(bad.status, 401);
      checks.push("wrong password denied");
      const login = await call("sign-in/email", { email: `${ids[0]}@example.invalid`, password });
      assert.equal(login.status, 200, await login.clone().text());
      const setCookie = login.headers.getSetCookie();
      assert.ok(setCookie.some((line) => /httponly/i.test(line) && /samesite=lax/i.test(line)));
      const cookie = setCookie.map((line) => line.split(";")[0]).join("; ");
      const headers = new Headers({ cookie });
      const user = await resolveUser(auth, db, headers);
      assert.equal(user?.id, ids[0]);
      assert.equal(user?.role, "ADMIN");
      checks.push("login, HttpOnly cookie and current role");
      const goals = await db.goal.findMany({ where: { userId: user!.id } });
      assert.equal(goals.length, 1);
      assert.equal(goals[0].title, "Private goal 0");
      checks.push("owner scoped data");
      const forged = new Headers({ cookie: cookie.replace(/session_token=[^;]+/, "session_token=forged") });
      assert.equal(await resolveUser(auth, db, forged), null);
      checks.push("forged session denied");
      await db.user.update({ where: { id: ids[0] }, data: { status: "DISABLED" } });
      assert.equal(await resolveUser(auth, db, headers), null);
      const disabled = await call("sign-in/email", { email: `${ids[0]}@example.invalid`, password });
      assert.equal(disabled.status, 401);
      checks.push("disabled account and existing session denied");
      await db.user.update({ where: { id: ids[0] }, data: { status: "ACTIVE" } });
      assert.equal(await resolveUser(auth, db, headers), null);
      checks.push("restoring account does not resurrect revoked session");
      const restored = await call("sign-in/email", { email: `${ids[0]}@example.invalid`, password }, undefined, baseURL, "192.0.2.14");
      assert.equal(restored.status, 200);
      const restoredCookie = restored.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
      const csrf = await call("sign-out", {}, restoredCookie, "https://untrusted.example");
      assert.equal(csrf.status, 403);
      checks.push("cross origin sign out rejected");
      const logout = await call("sign-out", {}, restoredCookie);
      assert.equal(logout.status, 200);
      assert.equal(await resolveUser(auth, db, new Headers({ cookie: restoredCookie })), null);
      checks.push("logout revokes saved session");
      const second = await call("sign-in/email", { email: `${ids[1]}@example.invalid`, password }, undefined, baseURL, "192.0.2.12");
      assert.equal(second.status, 200);
      const secondHeaders = new Headers({ cookie: second.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ") });
      await db.session.updateMany({ where: { userId: ids[1] }, data: { expiresAt: new Date(0) } });
      assert.equal(await resolveUser(auth, db, secondHeaders), null);
      checks.push("expired session denied");
      const signup = await call("sign-up/email", { email: "not-created@example.invalid", name: "No signup", password });
      assert.notEqual(signup.status, 200);
      checks.push("public signup disabled");
      for (let i = 0; i < 6; i++) {
        const result = await call("sign-in/email", { email: `${ids[1]}@example.invalid`, password: "bad-password" }, undefined, baseURL, "192.0.2.13");
        if (i === 5) assert.equal(result.status, 429);
      }
      checks.push("persistent login rate limit");
      const replacement = crypto.randomUUID();
      const reset = await localAccountWorker.fetch(new Request("http://localhost/", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "reset-password", email: `${ids[1]}@example.invalid`, name: "", role: "USER", digest: await hash(replacement, 12) }),
      }), env);
      assert.equal(reset.status, 200);
      assert.equal(await db.session.count({ where: { userId: ids[1] } }), 0);
      const oldPassword = await call("sign-in/email", { email: `${ids[1]}@example.invalid`, password }, undefined, baseURL, "192.0.2.15");
      assert.equal(oldPassword.status, 401);
      const newPassword = await call("sign-in/email", { email: `${ids[1]}@example.invalid`, password: replacement }, undefined, baseURL, "192.0.2.15");
      assert.equal(newPassword.status, 200);
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: ids[1] } })).role, "USER");
      checks.push("local password reset, old password rejected and sessions revoked");
      return Response.json({ ok: true, checks });
    } finally {
      await db.user.deleteMany({ where: { id: { in: ids } } });
      await db.rateLimit.deleteMany({ where: { key: { contains: "192.0.2." } } });
      await db.$disconnect();
    }
  },
};
export default worker;
