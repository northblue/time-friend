"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/components/language-provider";
import { authClient } from "@/lib/auth-client";
import { normalizeEmail, validEmail } from "@/lib/email-code";

export function LoginForm({ initialError = "" }: { initialError?: string }) {
  const t = useTranslations(); const router = useRouter();
  const [email, setEmail] = useState(""); const [code, setCode] = useState("");
  const [pending, setPending] = useState(false); const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState(initialError); const [sent, setSent] = useState(false);
  const lock = useRef(false);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(value => Math.max(0, value-1)), 1000); return () => clearTimeout(timer); }, [cooldown]);
  function failure(status?: number, code?: string) {
    return code === "TOO_MANY_ATTEMPTS" || status === 429 ? "Too many attempts. Please wait a minute and try again." : status === 403 ? "Sign-in was blocked for this address. Refresh the page and try again." : status && status >= 500 ? "Sign-in is temporarily unavailable. Please try again." : "The code is invalid or expired. Request a new code and try again.";
  }
  async function sendCode() {
    if (lock.current || cooldown) return;
    if (!validEmail(normalizeEmail(email))) { setError("Enter a valid email address."); return; }
    lock.current = true; setPending(true); setError("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: normalizeEmail(email), type: "sign-in" });
      if (result.error) setError(failure(result.error.status, result.error.code));
      else { setSent(true); setCooldown(60); setCode(""); }
    } catch { setError("We couldn’t connect. Please try again."); }
    finally { lock.current = false; setPending(false); }
  }
  return <form method="post" action="/api/login" className="auth-form" onSubmit={async event => {
    event.preventDefault(); if (lock.current) return;
    lock.current = true; setPending(true); setError("");
    try {
      const result = await authClient.signIn.emailOtp({ email: normalizeEmail(email), otp: code });
      if (result.error) setError(failure(result.error.status, result.error.code));
      else { router.replace("/today"); router.refresh(); }
    } catch { setError("We couldn’t connect. Please try again."); }
    finally { lock.current = false; setPending(false); }
  }}>
    <label htmlFor="email">{t("Email")}</label>
    <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} disabled={pending} placeholder="you@example.com" onChange={event => { setEmail(event.target.value); setSent(false); setCode(""); }} />
    <button type="button" className="button" disabled={pending || cooldown > 0} onClick={sendCode}>{pending ? t("Please wait…") : cooldown ? t("Resend in {seconds}s", { seconds: cooldown }) : t(sent ? "Resend code" : "Send verification code")}</button>
    <noscript><button type="submit" className="button" name="operation" value="send" formNoValidate>{t("Send verification code")}</button></noscript>
    <span role="status" className="password-help">{sent && t("If your account is active, a code has been sent. Check your inbox and spam folder.")}</span>
    <label htmlFor="code">{t("Verification code")}</label>
    <input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required value={code} disabled={pending} placeholder="000000" aria-describedby="code-help" onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
    <p id="code-help" className="password-help">{t("Enter the 6-digit email code. It expires in 10 minutes and can only be used once.")}</p>
    {error && <p role="alert" className="form-error">{t(error)}</p>}
    <button type="submit" className="button" disabled={pending}>{t(pending ? "Signing in…" : "Sign in")} <span aria-hidden="true">↗</span></button>
  </form>;
}
