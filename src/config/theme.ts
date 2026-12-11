/**
 * Brand colour tokens. These are written to :root as CSS variables by the
 * root layout, so changing a value here (or, from Phase 3, in site_settings)
 * re-themes the whole site. Tailwind utilities like `bg-crimson` read them.
 */
export const themeColors = {
  crimson: "#A8123E",
  "crimson-deep": "#7E0C2D",
  maroon: "#3B0D0F",
  "maroon-ink": "#1F0607",
  mustard: "#F4B41A",
  "mustard-deep": "#D99A08",
  tan: "#E9D2B0",
  "tan-deep": "#D7B98C",
  paper: "#F5F5F4",
  ink: "#14100F",
  success: "#2F8F4E",
  ember: "#FF7A1A",
} as const;

export type ThemeColor = keyof typeof themeColors;

/**
 * Values may come from the database, so only token-shaped keys and hex colours
 * are written (anything else is dropped) to keep the inline <style> safe.
 */
export function themeToCss(colors: Record<string, string> = themeColors): string {
  const vars = Object.entries({ ...themeColors, ...colors })
    .filter(([k, v]) => /^[a-z][a-z-]{0,30}$/.test(k) && /^#[0-9a-fA-F]{3,8}$/.test(v))
    .map(([k, v]) => `--${k}:${v};`)
    .join("");
  return `:root{${vars}}`;
}
