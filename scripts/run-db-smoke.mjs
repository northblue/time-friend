import assert from "node:assert/strict";
import { unstable_dev } from "wrangler";

// This test Worker is launched locally by the harness, never deployed.
const worker = await unstable_dev("scripts/db-smoke.ts", {
  config: "wrangler.local.jsonc",
  local: true,
  ip: "127.0.0.1",
  port: 0,
  experimental: { disableExperimentalWarning: true },
});
try {
  const response = await worker.fetch();
  assert.equal(response.status, 200, await response.clone().text());
  const result = await response.json();
  assert.equal(result.ok, true);
  console.log("PASS: Prisma → Workers runtime → local D1", result.checks);
} finally {
  await worker.stop();
}
