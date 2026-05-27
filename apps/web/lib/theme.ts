import type { CSSProperties } from "react";

export function buildThemeStyle(
  themeConfig: Record<string, unknown> | null | undefined,
): CSSProperties {
  const config = themeConfig ?? {};
  const colors = (config as any).colors ?? {};
  const typography = (config as any).typography ?? {};
  const button = (config as any).button ?? {};

  const style: Record<string, any> = {};

  if (colors.background) style["--background"] = colors.background;
  if (colors.text) style["--foreground"] = colors.text;
  if (colors.primary) style["--primary"] = colors.primary;
  if (colors.card) style["--card"] = colors.card;
  if (colors.border) style["--border"] = colors.border;
  if (colors.primaryForeground) style["--primary-foreground"] = colors.primaryForeground;
  if (colors.cardForeground) style["--card-foreground"] = colors.cardForeground;

  if (button.radius) style["--radius"] = button.radius;

  if (typography.fontFamily) style.fontFamily = typography.fontFamily;

  return style as CSSProperties;
}
