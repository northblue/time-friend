import { getTranslations } from "@/lib/i18n/server";
export default async function Loading() {
  const t = await getTranslations();
  return <main className="content" role="status"><p>{t("Making room for your goals…")}</p></main>;
}
