import assert from "node:assert/strict";
import { unstable_dev } from "wrangler";

// Run against an already-started Workers preview on localhost:8787.
const base = process.argv[2] || "http://localhost:8787";
assert.ok(["http://localhost:8787", "http://192.168.4.21:8787"].includes(base), "Use a configured local test origin.");
async function expectRedirect(response, path) {
  if (response.status === 307) {
    assert.equal(new URL(response.headers.get("location"), base).pathname, path);
  } else {
    // Next.js may have started streaming the loading boundary before redirect().
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /NEXT_REDIRECT|http-equiv="refresh"/);
    assert.ok(html.includes(path));
    assert.doesNotMatch(html, /Visible private test goal|Other users hidden test goal/);
  }
}
const helper = await unstable_dev("scripts/auth-smoke.ts", {
  config: "wrangler.local.jsonc", local: true, ip: "127.0.0.1", port: 0,
  experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false },
});
const id = "http-test-" + crypto.randomUUID();
const fixture = (remove = false) => helper.fetch("http://localhost/fixture", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, remove, otherLogin: true }),
});
try {
  const seed = await fixture();
  assert.equal(seed.status, 200, await seed.clone().text());
  const credentials = await seed.json();
  const anonymous = await fetch(`${base}/goals`, { redirect: "manual" });
  await expectRedirect(anonymous, "/login");
  const loginPage = await fetch(`${base}/login`);
  assert.equal(loginPage.status, 200);
  const loginHtml = await loginPage.text();
  assert.match(loginHtml, /Welcome back/);
  const formTag = loginHtml.match(/<form\b[^>]*>/)?.[0] ?? "";
  assert.match(formTag, /method="post"/);
  assert.match(formTag, /action="\/api\/login"/);
  const login = await fetch(`${base}/api/auth/sign-in/email`, {
    method: "POST", headers: { "content-type": "application/json", origin: base, "cf-connecting-ip": "192.0.2.21" }, body: JSON.stringify(credentials),
  });
  assert.equal(login.status, 200, await login.clone().text());
  const cookie = login.headers.getSetCookie().map((item) => item.split(";")[0]).join("; ");
  const session = await fetch(`${base}/api/auth/get-session`, { headers: { cookie } });
  assert.equal(session.status, 200);
  assert.equal((await session.json()).user.email, credentials.email);
  const goals = await fetch(`${base}/goals`, { headers: { cookie } });
  assert.equal(goals.status, 200);
  const html = await goals.text();
  assert.match(html, /Visible private test goal/);
  assert.doesNotMatch(html, /Other users hidden test goal/);
  const postForm = (path, data, sessionCookie = cookie, origin = base) => fetch(`${base}${path}`, {
    method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", origin, cookie: sessionCookie }, body: new URLSearchParams(data),
  });
  const created = await postForm("/api/goals", { title: "Learn Next.js through small steps", horizon: "LONG_TERM", description: "A real persistence check", targetDate: "2027-01-01" });
  assert.equal(created.status, 303);
  const goalPath = created.headers.get("location");
  assert.match(goalPath, /^\/goals\/[^?]+$/);
  const goalId = goalPath.split("/").at(-1);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  assert.equal((await postForm(`/api/goals/${goalId}/milestones`, { title: "Read a chapter", plannedDate: today })).status, 303);
  assert.equal((await postForm(`/api/goals/${goalId}/milestones`, { title: "Write a working feature" })).status, 303);
  const detail = await (await fetch(`${base}${goalPath}`, { headers: { cookie } })).text();
  const stepPath = detail.match(/action="(\/api\/goals\/[^/]+\/milestones\/[^"/]+)"/)?.[1];
  assert.ok(stepPath, "Milestone form should render");
  assert.equal((await postForm(stepPath, { complete: "true" })).status, 303);
  const updated = await (await fetch(`${base}${goalPath}`, { headers: { cookie } })).text();
  assert.match(updated, /50%/);
  const dayPage = await (await fetch(`${base}/goals?date=${today}`, { headers: { cookie } })).text();
  assert.match(dayPage, /Completed on this day/);
  assert.match(dayPage, /Jump to a day/);
  assert.doesNotMatch(dayPage, /Other users hidden test goal/);
  const secondLogin = await fetch(`${base}/api/auth/sign-in/email`, {
    method: "POST", headers: { "content-type": "application/json", origin: base, "cf-connecting-ip": "192.0.2.23" }, body: JSON.stringify({ email: `${id}-other@example.invalid`, password: credentials.password }),
  });
  assert.equal(secondLogin.status, 200);
  const secondCookie = secondLogin.headers.getSetCookie().map((item) => item.split(";")[0]).join("; ");
  const deniedRead = await (await fetch(`${base}${goalPath}`, { headers: { cookie: secondCookie } })).text();
  assert.doesNotMatch(deniedRead, /Learn Next.js through small steps/);
  assert.equal((await postForm(stepPath, { complete: "false" }, secondCookie)).status, 404);
  assert.equal((await postForm(`/api/goals/${goalId}/milestones`, { title: "Not yours" }, secondCookie)).status, 404);
  assert.equal((await postForm("/api/goals", { title: "Blocked", horizon: "LONG_TERM" }, "")).status, 401);
  assert.equal((await postForm(stepPath, { complete: "false" }, cookie, "https://untrusted.example")).status, 403);
  assert.equal((await postForm(stepPath, { complete: "false" })).status, 303);
  const undone = await (await fetch(`${base}${goalPath}`, { headers: { cookie } })).text();
  assert.match(undone, /0%/);
  const invalid = await postForm("/api/goals", { title: "Invalid date", horizon: "SHORT_TERM", targetDate: "2026-02-30" });
  assert.equal(invalid.status, 303);
  assert.match(invalid.headers.get("location"), /\/goals\/new\?error=/);
  console.log("PASS: Goal creation, planned milestones, complete/undo, persisted progress, day records, invalid date and cross-user read/write rejection.");
  const ajaxPost = (path, data, sessionCookie = cookie) => fetch(`${base}${path}`, {
    method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", origin: base, cookie: sessionCookie }, body: new URLSearchParams(data),
  });
  const ajaxCreated = await ajaxPost("/api/goals", { title: "An asynchronously created goal", horizon: "SHORT_TERM" });
  assert.equal(ajaxCreated.status, 200);
  assert.equal(ajaxCreated.headers.get("location"), null);
  const ajaxPath = (await ajaxCreated.json()).redirectTo;
  const ajaxGoalId = ajaxPath.split("/").at(-1);
  const ajaxAdded = await ajaxPost(`/api/goals/${ajaxGoalId}/milestones`, { title: "Save without reloading", plannedDate: today });
  assert.equal(ajaxAdded.status, 200);
  assert.equal((await ajaxAdded.json()).redirectTo, ajaxPath);
  const ajaxDetail = await (await fetch(`${base}${ajaxPath}`, { headers: { cookie } })).text();
  const ajaxStepPath = ajaxDetail.match(/action="(\/api\/goals\/[^/]+\/milestones\/[^"/]+)"/)?.[1];
  assert.ok(ajaxStepPath);
  assert.equal((await ajaxPost(ajaxStepPath, { complete: "true" })).status, 200);
  assert.match(await (await fetch(`${base}${ajaxPath}`, { headers: { cookie } })).text(), /100%/);
  assert.equal((await ajaxPost(ajaxStepPath, { complete: "false" })).status, 200);
  const ajaxInvalid = await ajaxPost("/api/goals", { title: "   ", horizon: "SHORT_TERM" });
  assert.equal(ajaxInvalid.status, 400);
  assert.match((await ajaxInvalid.json()).error, /title/);
  assert.equal((await ajaxPost(ajaxStepPath, { complete: "true" }, secondCookie)).status, 404);
  assert.equal((await ajaxPost(ajaxStepPath, { complete: "true" }, "")).status, 401);
  console.log("PASS: AJAX JSON create/add/complete/undo without HTTP redirect, validation errors and user isolation.");
  const tomorrowDate = new Date(`${today}T12:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  const todoCreated = await ajaxPost("/api/todos", { title: "Take a walk tomorrow", plannedDate: tomorrow, notes: "A little fresh air" });
  assert.equal(todoCreated.status, 200);
  assert.equal((await todoCreated.json()).redirectTo, `/todos?date=${tomorrow}`);
  const readTodos = async () => (await fetch(`${base}/todos?date=${tomorrow}`, { headers: { cookie } })).text();
  let todoHtml = await readTodos();
  assert.match(todoHtml, /Take a walk tomorrow/);
  const standalonePath = todoHtml.match(/action="(\/api\/todos\/[^"/]+)"/)?.[1];
  assert.ok(standalonePath);
  assert.equal((await ajaxPost(standalonePath, { complete: "true" })).status, 200);
  assert.match(await readTodos(), /Undo: Take a walk tomorrow/);
  assert.equal((await ajaxPost(standalonePath, { complete: "false" })).status, 200);
  const linkedCreated = await ajaxPost("/api/todos", { title: "Practice one Next.js feature", plannedDate: tomorrow, goalId });
  assert.equal(linkedCreated.status, 200);
  todoHtml = await readTodos();
  const todoPaths = [...todoHtml.matchAll(/action="(\/api\/todos\/[^"/]+)"/g)].map((match) => match[1]);
  const linkedPath = todoPaths.find((path) => path !== standalonePath);
  assert.ok(linkedPath);
  assert.equal((await ajaxPost(linkedPath, { complete: "true" })).status, 200);
  let linkedDetail = await (await fetch(`${base}${goalPath}`, { headers: { cookie } })).text();
  assert.match(linkedDetail, /Undo: Practice one Next.js feature/);
  assert.match(linkedDetail, /33%/);
  const milestonePaths = [...linkedDetail.matchAll(/action="(\/api\/goals\/[^/]+\/milestones\/[^"/]+)"/g)].map((match) => match[1]);
  const linkedStepPath = milestonePaths.at(-1);
  assert.ok(linkedStepPath);
  assert.equal((await ajaxPost(linkedStepPath, { complete: "false" })).status, 200);
  assert.match(await readTodos(), /Complete: Practice one Next.js feature/);
  // Promote a completed standalone activity after creation; its state is retained.
  assert.equal((await ajaxPost(standalonePath, { complete: "true" })).status, 200);
  assert.equal((await ajaxPost(standalonePath, { operation: "link", goalId })).status, 200);
  assert.equal((await ajaxPost(standalonePath, { operation: "link", goalId })).status, 400);
  linkedDetail = await (await fetch(`${base}${goalPath}`, { headers: { cookie } })).text();
  assert.match(linkedDetail, /Undo: Take a walk tomorrow/);
  const calendarWithTodos = await (await fetch(`${base}/goals?date=${today}`, { headers: { cookie } })).text();
  assert.ok(calendarWithTodos.includes(`${today}: 1 completed, 0 unfinished planned activities`), "Linked to-do must not count twice");
  assert.equal((await ajaxPost(standalonePath, { complete: "false" }, secondCookie)).status, 404);
  assert.equal((await ajaxPost(standalonePath, { operation: "link", goalId }, secondCookie)).status, 404);
  assert.equal((await ajaxPost("/api/todos", { title: "Not my goal", plannedDate: tomorrow, goalId }, secondCookie)).status, 404);
  assert.equal((await ajaxPost("/api/todos", { title: "Anonymous", plannedDate: tomorrow }, "")).status, 401);
  assert.equal((await ajaxPost("/api/todos", { title: "Invalid day", plannedDate: "2026-02-30" })).status, 400);
  console.log("PASS: Tomorrow to-dos, complete/undo, optional goal linking at creation/later, bidirectional status sync, duplicate-link rejection and calendar deduplication.");
  const signedInLogin = await fetch(`${base}/login`, { headers: { cookie }, redirect: "manual" });
  await expectRedirect(signedInLogin, "/goals");
  const signup = await fetch(`${base}/api/auth/sign-up/email`, { method: "POST", headers: { "content-type": "application/json", origin: base }, body: JSON.stringify(credentials) });
  assert.equal(signup.status, 404);
  const logout = await fetch(`${base}/api/auth/sign-out`, { method: "POST", headers: { "content-type": "application/json", origin: base, cookie }, body: "{}" });
  assert.equal(logout.status, 200);
  const revoked = await fetch(`${base}/goals`, { headers: { cookie }, redirect: "manual" });
  await expectRedirect(revoked, "/login");
  // Browser-native fallback must also work without hydrated JavaScript.
  const formLogin = await fetch(`${base}/api/login`, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", origin: base, "cf-connecting-ip": "192.0.2.22", "sec-fetch-mode": "navigate", "sec-fetch-site": "same-origin" },
    body: new URLSearchParams(credentials),
  });
  assert.equal(formLogin.status, 303);
  assert.equal(formLogin.headers.get("location"), "/goals");
  const formCookie = formLogin.headers.getSetCookie().map((item) => item.split(";")[0]).join("; ");
  const formGoals = await fetch(`${base}/goals`, { headers: { cookie: formCookie } });
  assert.match(await formGoals.text(), /Visible private test goal/);
  const wrongOrigin = await fetch(`${base}/api/login`, {
    method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", origin: "https://untrusted.example" }, body: new URLSearchParams(credentials),
  });
  assert.equal(wrongOrigin.status, 303);
  assert.equal(wrongOrigin.headers.get("location"), "/login?error=origin");
  assert.equal((await fetch(`${base}/api/login`)).status, 405);
  console.log("PASS: Native POST form login without JavaScript, clean redirect URLs and untrusted origin rejection.");
  console.log("PASS: Next.js HTTP login, private goal rendering, signup blocked, logout and saved-cookie revocation.");
} finally {
  try { await fixture(true); } finally { await helper.stop(); }
}
