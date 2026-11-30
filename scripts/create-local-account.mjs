import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { unstable_dev } from "wrangler";

if (!process.stdin.isTTY) throw new Error("Run this command in an interactive terminal. Password input is hidden.");
let muted = false;
const output = new Writable({ write(chunk, _encoding, done) { if (!muted) process.stdout.write(chunk); done(); } });
const prompt = createInterface({ input: process.stdin, output, terminal: true });
let account;
if (process.argv.includes("--reset-password") || process.argv.includes("--production")) throw new Error("Password login has been retired. Sign in with an email verification code.");
try {
  const email = (await prompt.question("Email: ")).trim().toLowerCase();
  const name = (await prompt.question("Display name: ")).trim();
  const role = (await prompt.question("Role (USER or ADMIN): ")).trim().toUpperCase();
  if (!email || !name || !["USER", "ADMIN"].includes(role)) throw new Error("Email, name and a valid role are required.");
  account = { email, name, role };
} finally { muted = false; prompt.close(); }

const worker = await unstable_dev("scripts/local-account-worker.ts", {
  config: "wrangler.local.jsonc", local: true, ip: "127.0.0.1", port: 0,
  experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false },
});
try {
  const response = await worker.fetch("http://localhost/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(account) });
  if (!response.ok) throw new Error(await response.text());
  console.log("Local email-code account created. No remote database was changed.");
} finally { await worker.stop(); }
