import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTranslations } from "@/lib/i18n/server";
import { getTheme } from "@/lib/theme-server";
import { AppShell } from "@/components/app-shell";
import { SignOut } from "@/components/sign-out";
import { ThemePicker } from "@/components/theme-picker";
export default async function MorePage() {
 const user = await requireUser(); const [t, theme] = await Promise.all([getTranslations(), getTheme()]);
 return <AppShell active="more" user={user}><div className="dash-content"><header className="dash-heading"><div><p className="dash-date">{t("YOUR WORKSPACE")}</p><h1>{t("More")}</h1></div></header><section className="dash-card dash-appearance"><span className="dash-kicker">{t("MAKE IT YOURS")}</span><h2>{t("Appearance")}</h2><p>{t("Choose a color palette for your workspace.")}</p><ThemePicker theme={theme}/></section><section className="dash-card dash-account"><h2>{user.name || user.email}</h2><p>{user.email}</p><p>{t(user.role === "ADMIN" ? "Administrator" : "Personal workspace")}</p><p>{t("Use the language selector at the top to switch languages.")}</p><SignOut/></section><section className="dash-card dash-shortcuts"><h2>{t("Quick links")}</h2><Link href="/todos?view=all">{t("All activities")}</Link><Link href="/goals#calendar-title">{t("Your days")}</Link><Link href="/goals">{t("Your goals & projects")}</Link></section></div></AppShell>;
}
