import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";

try {
  await writeFile(".dev.vars", `NEXTJS_ENV=development\nAUTH_URL=http://localhost:8787\nAUTH_SECRET=${randomBytes(48).toString("base64url")}\n`, { flag: "wx", mode: 0o600 });
  console.log("Created .dev.vars with a random local secret. Values were not printed.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(".dev.vars already exists; preserved without changes.");
}
