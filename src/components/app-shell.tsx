import Link from "next/link";
import { getTranslations } from "@/lib/i18n/server";
import { AppIcon } from "./app-icon";
import { SignOut } from "./sign-out";
type Active = "today" | "planner" | "goals" | "more";
export async function AppShell({ active, user, children }: { active: Active; user: { name: string | null; email: string; role: string }; children: React.ReactNode }) {
  const t = await getTranslations();
  const items = [{ id: "today", href: "/today", label: "Today" }, { id: "planner", href: "/todos", label: "Planner" }, { id: "goals", href: "/goals", label: "Goals" }, { id: "more", href: "/more", label: "More" }];
  const links = items.map(item => <Link key={item.id} href={item.href} aria-current={active === item.id ? "page" : undefined}><AppIcon name={item.id}/><span>{t(item.label)}</span></Link>);
  return <div className="app-shell"><a className="app-skip" href="#app-content">{t("Skip to content")}</a><aside className="app-sidebar"><Link className="app-brand" href="/today"><span>t.</span>time friend</Link><span className="app-nav-caption">{t("YOUR WORKSPACE")}</span><nav aria-label={t("Main navigation")}>{links}</nav><div className="app-sidebar-bottom"><p>{t("A little progress, every day.")}</p><div className="app-user"><span className="app-avatar">{(user.name || user.email).slice(0,2).toUpperCase()}</span><div><strong>{user.name || user.email}</strong><small>{t(user.role === "ADMIN" ? "Administrator" : "Personal workspace")}</small></div></div><SignOut/></div></aside><main id="app-content" className="app-main">{children}</main><nav className="app-bottom-nav" aria-label={t("Mobile navigation")}>{links}</nav></div>;
}
