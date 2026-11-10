import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "@/generated/prisma/client";

// Bindings belong to the current request. Do not cache this client globally.
export async function getDb() {
  const { env } = await getCloudflareContext({ async: true });
  return new PrismaClient({ adapter: new PrismaD1(env.DB) });
}
