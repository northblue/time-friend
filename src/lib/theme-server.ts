import "server-only";
import { cookies } from "next/headers";
import { resolveThemeId, type ThemeId } from "./theme";

export async function getTheme(): Promise<ThemeId> {
  const value = (await cookies()).get("time-friend-theme")?.value;
  return resolveThemeId(value) ?? "earthy";
}
