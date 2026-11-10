import { getTranslations } from "@/lib/i18n/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations();
  const params = await searchParams;
  // Remove accidentally submitted credentials without reflecting them in the page.
  if ("password" in params || "email" in params) redirect("/login");
  const errors: Record<string, string> = {
    origin: t("This address isn’t configured for sign-in. On this computer, open http://localhost:8787/login."),
    credentials: t("Unable to sign in. Check your email and password."),
    invalid: t("Enter a valid email address and your password."),
    limited: t("Too many attempts. Please wait a minute and try again."),
    unavailable: t("Sign-in is temporarily unavailable. Please try again."),
  };
  const error = typeof params.error === "string" ? errors[params.error] ?? "" : "";
  if (await getCurrentUser()) redirect("/goals");
  return <main className="login-page"><section className="login-story">
    <Link className="brand" href="/login"><span className="brand-mark">t.</span>time friend</Link>
    <div><span className="eyebrow">{t("SMALL STEPS. MEANINGFUL PROGRESS.")}</span><h1>{t("Good things")}<br /><em>{t("take a little time.")}</em></h1><p>{t("Make room for what matters.")}<br />{t("Grow into the person you want to become.")}</p></div>
    <span className="eyebrow">{t("BE A FRIEND TO YOUR FUTURE SELF.")}</span>
  </section><section className="login-panel"><div className="login-card"><span className="eyebrow">{t("YOUR SPACE TO GROW")}</span><h2>{t("Welcome back.")}</h2><p>{t("One small step starts here.")}</p><LoginForm initialError={error} /><p className="auth-note">{t("Accounts are currently created by invitation.")}<br />{t("Contact your administrator if you need access.")}</p></div></section></main>;
}
