import assert from "node:assert/strict";
import { unstable_dev } from "wrangler";

const worker = await unstable_dev("scripts/auth-smoke.ts", {
  config: "wrangler.local.jsonc", local: true, ip: "127.0.0.1", port: 0,
  experimental: { disableExperimentalWarning: true, watch: false },
});
try {
  const response = await worker.fetch();
  assert.equal(response.status, 200, await response.clone().text());
  const result = await response.json();
  assert.equal(result.ok, true);
  console.log("PASS: Authentication in Workers + D1", result.checks);
} finally { await worker.stop(); }
