import { hashCode } from "./email-code";
export async function reserveCodeSend(db: D1Database, secret: string, email: string, now = Date.now()) {
  const key = await hashCode(secret, `send:${email}`);
  for (const [suffix, window, max] of [["cooldown", 60000, 1], ["hour", 3600000, 5]] as const) {
    const result = await db.prepare(`INSERT INTO "RateLimit" ("id","key","count","lastRequest") VALUES (?,?,1,?)
      ON CONFLICT("key") DO UPDATE SET
        "count"=CASE WHEN "lastRequest"<=? THEN 1 ELSE "count"+1 END,
        "lastRequest"=CASE WHEN "lastRequest"<=? THEN ? ELSE "lastRequest" END
      WHERE "lastRequest"<=? OR "count"<? RETURNING "count"`)
      .bind(crypto.randomUUID(), `email-code:${suffix}:${key}`, now, now-window, now-window, now, now-window, max).all();
    if (result.results.length === 0) return false;
  }
  return true;
}
