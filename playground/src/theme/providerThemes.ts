import {
  createDarkTheme, createLightTheme, teamsDarkTheme, teamsLightTheme, webDarkTheme, webLightTheme,
  type BrandVariants, type Theme,
} from "@fluentui/react-components";
import { SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent";
import type { GalleryAccent } from "../demos/preview/gallery-accents";

// Microsoft Fluent UI's Office brand ramp at 60f9a22bc6e4d8428bd107f470a8a0487612c14f.
const office = {
  10: "#29130b", 20: "#4d2415", 30: "#792000", 40: "#99482b",
  50: "#a52c00", 60: "#c33400", 70: "#e06a3f", 80: "#d83b01",
  90: "#dd4f1b", 100: "#fe7948", 110: "#ff865a", 120: "#ff9973",
  130: "#e8825d", 140: "#ffb498", 150: "#f4beaa", 160: "#f9dcd1",
} satisfies BrandVariants;

// This catalog mounts FluentProvider directly to keep state across skin switches.
function profile(theme: Theme): Theme {
  return { ...theme, ...SHADCN_FLUENT_RADIUS_TOKENS };
}

export const galleryThemes = {
  web: { light: profile(webLightTheme), dark: profile(webDarkTheme) },
  teams: { light: profile(teamsLightTheme), dark: profile(teamsDarkTheme) },
  office: {
    // Use darker stops from the same Office ramp behind Nova's white primary label.
    light: profile({ ...createLightTheme(office), colorBrandForegroundLink: office[60], colorBrandBackgroundHover: office[60] }),
    dark: profile({ ...createDarkTheme(office), colorBrandBackground: office[60] }),
  },
} satisfies Record<GalleryAccent, { light: Theme; dark: Theme }>;

function themesFor(brand: BrandVariants) {
  return {
    light: profile({ ...createLightTheme(brand), colorNeutralBackground1: "#fff3fc" }),
    dark: profile({ ...createDarkTheme(brand), colorNeutralBackground1: "#302632" }),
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
