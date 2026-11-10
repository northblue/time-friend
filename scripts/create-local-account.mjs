import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hash, truncates } from "bcryptjs";
import { unstable_dev } from "wrangler";

if (!process.stdin.isTTY) throw new Error("Run this command in an interactive terminal. Password input is hidden.");
let muted = false;
const output = new Writable({ write(chunk, _encoding, done) { if (!muted) process.stdout.write(chunk); done(); } });
const prompt = createInterface({ input: process.stdin, output, terminal: true });
let account;
const resetting = process.argv.includes("--reset-password");
try {
  const email = (await prompt.question("Email: ")).trim().toLowerCase();
  const name = resetting ? "" : (await prompt.question("Display name: ")).trim();
  const role = resetting ? "USER" : (await prompt.question("Role (USER or ADMIN): ")).trim().toUpperCase();
  process.stdout.write("Password (12+ characters, at most 72 UTF-8 bytes): ");
  muted = true;
  const password = await prompt.question("");
  process.stdout.write("\nConfirm password: ");
  const confirm = await prompt.question("");
  muted = false;
  process.stdout.write("\n");
  if (password !== confirm || password.length < 12 || truncates(password)) throw new Error("Passwords must match and satisfy the length limits.");
  if (!email || (!resetting && !name) || !["USER", "ADMIN"].includes(role)) throw new Error("Email, name and a valid role are required.");
  account = { email, name, role, digest: await hash(password, 12), mode: resetting ? "reset-password" : "create" };
} finally { muted = false; prompt.close(); }

const worker = await unstable_dev("scripts/local-account-worker.ts", {
  config: "wrangler.local.jsonc", local: true, ip: "127.0.0.1", port: 0,
  experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false },
});
try {
  const response = await worker.fetch("http://localhost/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(account) });
  if (!response.ok) throw new Error(await response.text());
  console.log(resetting ? "Local password updated and existing sessions revoked. Sign in with the new password." : "Local account created. No remote database was changed.");
} finally { await worker.stop(); }
