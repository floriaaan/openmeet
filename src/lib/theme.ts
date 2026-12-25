export const THEME_COOKIE = "theme";
export type Theme = "system" | "light" | "dark";
export const parseTheme = (value: string | undefined): Theme => (value === "light" || value === "dark" ? value : "system");

/** À appeler dans le navigateur : applique le choix et le retient un an. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}
