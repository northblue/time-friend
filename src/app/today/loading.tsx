import { getTranslations } from "@/lib/i18n/server";
export default async function Loading() { const t = await getTranslations(); return <main className="dash-loading" role="status">{t("Loading your day…")}</main>; }
