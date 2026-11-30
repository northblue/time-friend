export const THEME_IDS = ["earthy", "ocean", "summer", "dusk", "energy"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_IDS.includes(value as ThemeId);
}

const LEGACY_THEMES: Record<string, ThemeId> = {
  calm: "earthy",
  vivid: "ocean",
  playful: "summer",
};

export function resolveThemeId(value: unknown): ThemeId | null {
  if (isThemeId(value)) return value;
  return typeof value === "string" ? LEGACY_THEMES[value] ?? null : null;
}
