import { getTranslations } from "@/lib/i18n/server";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { AsyncForm } from "@/components/async-form";
import { GoalFields } from "@/components/goal-fields";

export default async function NewGoal({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getTranslations();
  const user = await requireUser();
  const { error } = await searchParams;
  return <AppShell active="goals" user={user}><div className="content detail-page"><Link className="back-link" href="/goals">{t("← Back to your goals")}</Link><span className="eyebrow">{t("A DIRECTION TO GROW IN")}</span><h1>{t("Create a goal.")}</h1><p className="intro">{t("Start with something meaningful. The small steps come next.")}</p>
    <AsyncForm action="/api/goals" className="auth-form goal-form">
      <GoalFields />
      {error && <p role="alert" className="form-error">{t(error.slice(0, 200))}</p>}
      <button type="submit" className="button">{t("Create goal")}<span aria-hidden="true">↗</span></button>
    </AsyncForm></div></AppShell>;
}
