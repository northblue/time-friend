"use client";
import { useTranslations } from "@/components/language-provider";


import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LoginForm({ initialError = "" }: { initialError?: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const result = await authClient.signIn.email({
        email: String(data.get("email")).trim().toLowerCase(),
        password: String(data.get("password")),
      });
      if (result.error) {
        setError(result.error.status === 429 ? t("Too many attempts. Please wait a minute and try again.") : t("Unable to sign in. Check your email and password."));
      } else {
        router.replace("/goals");
        router.refresh();
      }
    } catch {
      setError(t("We couldn’t connect. Please try again."));
    } finally { setPending(false); }
  }
  return <form method="post" action="/api/login" onSubmit={submit} onInvalid={() => setError(t("Enter a valid email address and your password."))} className="auth-form">
    <label htmlFor="email">{t("Email")}</label>
    <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="you@example.com" disabled={pending} />
    <label htmlFor="password">{t("Password")}</label>
    <div className="password-field">
      <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={72} disabled={pending} aria-describedby={error ? "login-error password-help" : "password-help"} />
      <button type="button" className="password-toggle" aria-controls="password" aria-pressed={showPassword} disabled={pending} onClick={() => setShowPassword(!showPassword)}>{showPassword ? t("Hide") : t("Show")}</button>
    </div>
    <p id="password-help" className="password-help">{t("Use the email and password you set up for this account.")}</p>
    {error && <p id="login-error" role="alert" className="form-error">{t(error)}</p>}
    <button className="button" disabled={pending} type="submit">{pending ? t("Signing in…") : t("Sign in")}<span aria-hidden="true">↗</span></button>
  </form>;
}
