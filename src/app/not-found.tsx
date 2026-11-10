import { getTranslations } from "@/lib/i18n/server";
import Link from "next/link";

export default async function NotFound() {
  const t = await getTranslations();
  return <main className="content"><h1>{t("A different path.")}</h1><p>{t("We couldn’t find that page.")}</p><Link className="button" href="/goals">{t("Back to goals")}</Link></main>;
}
