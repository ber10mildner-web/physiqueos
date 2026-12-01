export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "visely-theme";

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/** Browser bar / status bar colour per theme (matches --bg in globals.css). */
export const THEME_BG = { light: "#f3eee4", dark: "#1b1c1e" } as const;
