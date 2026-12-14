import { createDarkTheme, createLightTheme, type BrandVariants } from "@fluentui/react-components";

function themesFor(brand: BrandVariants) {
  return {
    light: { ...createLightTheme(brand), colorNeutralBackground1: "#fff3fc" },
    dark: { ...createDarkTheme(brand), colorNeutralBackground1: "#302632" },
  };
}

// Fluent uses 80 → 70 for rest → hover in light mode and 70 → 80 in dark mode.
export const providerThemes = {
  purple: themesFor({
    10: "#19091d", 20: "#290e2f", 30: "#37133f", 40: "#45184f",
    50: "#52205c", 60: "#5e246a", 70: "#692975", 80: "#7c318a",
    90: "#9b53a7", 100: "#bd83c7", 110: "#c997d2", 120: "#d5abdd",
    130: "#e1bfe6", 140: "#ebd3ef", 150: "#f4e4f6", 160: "#fbf3fc",
  }),
  green: themesFor({
    10: "#061a0f", 20: "#0a2516", 30: "#0d301d", 40: "#103a23",
    50: "#14452b", 60: "#194e32", 70: "#1e5738", 80: "#246341",
    90: "#38865a", 100: "#68c593", 110: "#80cfa4", 120: "#97d9b5",
    130: "#afe3c6", 140: "#c7ecd7", 150: "#def5e7", 160: "#f0fbf4",
  }),
};
