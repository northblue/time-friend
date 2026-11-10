import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { compare, hash } from "bcryptjs";
import type { PrismaClient } from "../generated/prisma/client";

// A request-scoped factory: D1 bindings must not be retained globally.
export function createAuth(db: PrismaClient, settings: { secret: string; baseURL: string; additionalOrigins?: string[] }) {
  if (settings.secret.length < 32) throw new Error("AUTH_SECRET must contain at least 32 characters.");
  return betterAuth({
    appName: "Time Friend",
    secret: settings.secret,
    baseURL: settings.baseURL,
    trustedOrigins: [settings.baseURL, ...(settings.additionalOrigins ?? [])],
    database: prismaAdapter(db, { provider: "sqlite", transaction: false }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 72,
      password: {
        hash: (password) => hash(password, 12),
        verify: ({ password, hash: digest }) => compare(password, digest),
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "USER", input: false },
        status: { type: "string", defaultValue: "ACTIVE", input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 7, cookieCache: { enabled: false } },
    rateLimit: {
      enabled: true,
      window: 60, max: 60,
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
      customStorage: {
        // One atomic SQLite statement: the default Prisma limiter requires
        // interactive transactions, which the D1 adapter cannot provide.
        consume: async (key, rule) => {
          const now = Date.now();
          const cutoff = now - rule.window * 1000;
          const rows = await db.$queryRaw<{ count: number; lastRequest: bigint }[]>`
            INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
            VALUES (${crypto.randomUUID()}, ${key}, 1, ${now})
            ON CONFLICT("key") DO UPDATE SET
              "count" = CASE WHEN "lastRequest" <= ${cutoff} THEN 1 ELSE "count" + 1 END,
              "lastRequest" = CASE WHEN "lastRequest" <= ${cutoff} THEN ${now} ELSE "lastRequest" END
            RETURNING "count", "lastRequest"
          `;
          const row = rows[0];
          return {
            allowed: row.count <= rule.max,
            retryAfter: row.count <= rule.max ? null : Math.max(1, Math.ceil((Number(row.lastRequest) + rule.window * 1000 - now) / 1000)),
          };
        },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: settings.baseURL.startsWith("https://") },
    },
    databaseHooks: {
      session: { create: { before: async (session) => {
        const user = await db.user.findUnique({ where: { id: session.userId } });
        if (!user || user.status !== "ACTIVE") {
          throw new APIError("UNAUTHORIZED", { message: "Unable to sign in with these credentials." });
        }
        return { data: session };
      } } },
    },
  });
}

export async function resolveUser(auth: ReturnType<typeof createAuth>, db: PrismaClient, headers: Headers) {
  const session = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
  if (!session) return null;
  // Re-read current role/status: disabling an account invalidates access immediately.
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") {
    await db.session.deleteMany({ where: { userId: session.user.id } });
    return null;
  }
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
