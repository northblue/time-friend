import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
export async function sendLoginCode(email: string, code: string) {
  const { env } = await getCloudflareContext({ async: true });
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) throw new Error("Email delivery is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.RESEND_FROM_EMAIL, to: [email], subject: "Your Time Friend verification code / 登录验证码", text: `Your Time Friend verification code is ${code}. It expires in 10 minutes and can only be used once.\n\n你的 Time Friend 登录验证码是 ${code}，10 分钟内有效，仅可使用一次。\n\nIf you did not request this, ignore this email. 如果不是你本人操作，请忽略此邮件。` }),
  });
  if (!response.ok) throw new Error(`Email delivery failed (${response.status}).`);
}
