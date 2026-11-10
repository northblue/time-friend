import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "./db";
import { createAuth, resolveUser } from "./auth-core";

export async function getAuth() {
  const { env } = await getCloudflareContext({ async: true });
  // Explicit local aliases only; production still trusts only AUTH_URL.
  const additionalOrigins = env.NEXTJS_ENV === "development"
    ? ["http://localhost:8787", "http://192.168.4.21:8787"]
    : [];
  return createAuth(await getDb(), { secret: env.AUTH_SECRET, baseURL: env.AUTH_URL, additionalOrigins });
}

export async function getCurrentUser() {
  return resolveUser(await getAuth(), await getDb(), await headers());
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
