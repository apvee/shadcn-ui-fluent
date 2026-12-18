import type { Theme } from "@fluentui/react-components";
import type { ReactNode } from "react";

type Mode = "light" | "dark";

export interface ProviderProps {
  children: ReactNode;
  theme: Theme;
  mode?: Mode;
  dir?: "ltr" | "rtl";
  className?: string;
}

function linearChannel(hex: string): number {
  const channel = Number.parseInt(hex, 16) / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

export function inferThemeMode(theme: Theme): Mode {
  const color = theme.colorNeutralBackground1;
  // Only fully opaque hex colors have a known background in both SSR and the browser.
  const hex = typeof color === "string" && /^#([\da-f]{3}f?|[\da-f]{6}(?:ff)?)$/i.exec(color.trim());
  if (!hex) return "light";

  const rgb = hex[1].length <= 4 ? hex[1].replace(/./g, "$&$&") : hex[1];
  const luminance = 0.2126 * linearChannel(rgb.slice(0, 2))
    + 0.7152 * linearChannel(rgb.slice(2, 4))
    + 0.0722 * linearChannel(rgb.slice(4, 6));
  // The crossover between black and white contrast is approximately 0.18.
  return luminance < 0.18 ? "dark" : "light";
}

export function resolveThemeMode(theme: Theme, mode?: Mode): Mode {
  // Reject missing themes and standalone brand patches from JavaScript.
  // TypeScript checks the full Microsoft Theme contract.
  if (!theme || typeof theme !== "object" || Array.isArray(theme)
    || !("colorNeutralBackground1" in theme) || !("colorBrandBackground" in theme)) {
    throw new TypeError("A complete Fluent theme is required");
  }
  return mode ?? inferThemeMode(theme);
}
