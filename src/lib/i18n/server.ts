import "server-only";
import { cookies } from "next/headers";
import { translator, type Locale } from "./messages";
export async function getLocale(): Promise<Locale> { return (await cookies()).get("time-friend-locale")?.value === "zh" ? "zh" : "en"; }
export async function getTranslations() { return translator(await getLocale()); }
