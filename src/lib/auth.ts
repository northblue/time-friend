import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "./db";
import { sendLoginCode } from "./email";
import { createAuth, resolveUser } from "./auth-core";

export async function getAuth(db?: Awaited<ReturnType<typeof getDb>>) {
  const { env } = await getCloudflareContext({ async: true });
  // Explicit local aliases only; production still trusts only AUTH_URL.
  const additionalOrigins = env.NEXTJS_ENV === "development"
    ? [
        "http://localhost:8787",
        "http://192.168.4.21:8787",
        "http://localhost:8788",
        "http://192.168.4.21:8788",
      ]
    : [];
  return createAuth(db ?? await getDb(), { secret: env.AUTH_SECRET, baseURL: env.AUTH_URL, additionalOrigins, sendCode: sendLoginCode });
}

export const getCurrentUser = cache(async () => {
  const db = await getDb();
  return resolveUser(await getAuth(db), db, await headers());
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
