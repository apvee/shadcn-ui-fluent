import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { tokens as references, webLightTheme, type Theme } from "@fluentui/react-theme";

type Token = keyof Theme;

type ColorToken = Extract<Token, `color${string}`>;

export const semanticTokens = {
  accent: "colorSubtleBackgroundHover",
  "accent-foreground": "colorNeutralForeground1",
  background: "colorNeutralBackground1",
  border: "colorNeutralStroke1",
  card: "colorNeutralBackground1",
  "card-foreground": "colorNeutralForeground1",
  "chart-1": "colorBrandBackground",
  "chart-2": "colorPaletteGreenBackground3",
  "chart-3": "colorPaletteBerryBackground3",
  "chart-4": "colorPaletteMarigoldBackground3",
  "chart-5": "colorPaletteRedBackground3",
  destructive: "colorStatusDangerBackground3",
  "destructive-foreground": "colorNeutralForegroundOnBrand",
  foreground: "colorNeutralForeground1",
  input: "colorNeutralStrokeAccessible",
  muted: "colorNeutralBackground3",
  "muted-foreground": "colorNeutralForeground3",
  popover: "colorNeutralBackground1",
  "popover-foreground": "colorNeutralForeground1",
  primary: "colorBrandBackground",
  "primary-foreground": "colorNeutralForegroundOnBrand",
  ring: "colorCompoundBrandStroke",
  secondary: "colorNeutralBackground2",
  "secondary-foreground": "colorNeutralForeground1",
  sidebar: "colorNeutralBackground2",
  "sidebar-accent": "colorSubtleBackgroundHover",
  "sidebar-accent-foreground": "colorNeutralForeground1",
  "sidebar-border": "colorNeutralStroke2",
  "sidebar-foreground": "colorNeutralForeground1",
  "sidebar-primary": "colorBrandBackground",
  "sidebar-primary-foreground": "colorNeutralForegroundOnBrand",
  "sidebar-ring": "colorCompoundBrandStroke",
} as const satisfies Record<string, ColorToken>;

// Keep the Fluent token references distinct even when a profile shares values.
export const radius = {
  xs: references.borderRadiusSmall,
  sm: references.borderRadiusMedium,
  md: references.borderRadiusLarge,
  lg: references.borderRadiusXLarge,
  xl: references.borderRadius2XLarge,
  "2xl": references.borderRadius3XLarge,
  "3xl": references.borderRadius4XLarge,
  "4xl": references.borderRadius5XLarge,
};

export const shadows = {
  "2xs": "shadow2", xs: "shadow2", sm: "shadow4", md: "shadow8",
  lg: "shadow16", xl: "shadow28", "2xl": "shadow64",
} as const satisfies Record<string, Extract<Token, `shadow${string}`>>;

// Use the registry's hue anchors, independent of the current brand accent.
const hueAnchors = {
  red: "colorPaletteRedBackground3", orange: "colorPaletteDarkOrangeBackground3",
  amber: "colorPaletteMarigoldBackground3", yellow: "colorPaletteYellowBackground3",
  lime: "colorPaletteLightGreenBackground3", green: "colorPaletteGreenBackground3",
  emerald: "colorPaletteForestBorderActive", teal: "colorPaletteTealBorderActive",
  cyan: "colorPaletteLightTealBorderActive", sky: "colorPaletteCornflowerBorderActive",
  blue: "colorPaletteBlueBorderActive", indigo: "colorPaletteRoyalBlueBorderActive",
  violet: "colorPaletteGrapeBorderActive", purple: "colorPalettePurpleBorderActive",
  fuchsia: "colorPaletteMagentaBorderActive", pink: "colorPalettePinkBorderActive",
  rose: "colorPaletteCranberryBorderActive", slate: "colorPaletteSteelBorderActive",
  gray: "colorPalettePlatinumBorderActive", zinc: "colorPaletteAnchorBorderActive",
  neutral: "colorNeutralBackgroundStatic", stone: "colorPaletteMinkBorderActive",
  mauve: "colorPaletteLavenderBorderActive", olive: "colorPaletteDarkGreenBorderActive",
  mist: "colorPaletteSeafoamBorderActive", taupe: "colorPaletteBeigeBorderActive",
} as const satisfies Record<string, ColorToken>;
const tintByStop: Record<number, number> = {
  50: 95, 100: 90, 200: 76, 300: 55, 400: 28, 500: 0,
  600: 13, 700: 28, 800: 45, 900: 62, 950: 78,
};

const tailwind = readFileSync(new URL(import.meta.resolve("tailwindcss/theme.css")), "utf8");
const inventory = [...tailwind.matchAll(/--color-([a-z]+)-(\d+):/g)];
const anchors: Record<string, ColorToken> = hueAnchors;

// Use the pinned Tailwind defaults for Nova shadows, including the full layer list.
const shadowDefaults = new Map(Array.from(
  tailwind.matchAll(/^  --((?:inset-)?shadow-[\w-]+): (.+);$/gm),
  ([, name, value]) => [name, value],
));

function shadowAlias(name: string) {
  const value = shadowDefaults.get(name);
  assert(value, `Unknown Tailwind shadow: ${name}`);
  return [name, `var(--nova-${name === "shadow-2xs" ? "shadow-xs" : name}, ${value})`];
}

// Preserve Base Nova's font stacks and radius scale when the Fluent skin is absent.
const novaRadius = {
  xs: "0.125rem", sm: "calc(var(--radius) * 0.6)", md: "calc(var(--radius) * 0.8)",
  lg: "var(--radius)", xl: "calc(var(--radius) * 1.4)", "2xl": "calc(var(--radius) * 1.8)",
  "3xl": "calc(var(--radius) * 2.2)", "4xl": "calc(var(--radius) * 2.6)",
} satisfies Record<keyof typeof radius, string>;
const sans = "var(--nova-font-sans, 'Geist Variable', sans-serif)";

// Dashless registry keys. The CSS generator adds the custom property prefix.
export const themeAliases: Record<string, string> = {
  ...Object.fromEntries(Object.keys(semanticTokens).map(name => [
    `color-${name}`, name === "destructive-foreground"
      ? "var(--destructive-foreground, var(--primary-foreground))" : `var(--${name})`,
  ])),
  ...Object.fromEntries(Object.keys(shadows).map(size => shadowAlias(`shadow-${size}`))),
  "font-heading": sans,
  "font-sans": sans,
  "font-mono": "var(--nova-font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)",
  ...Object.fromEntries(["2xs", "xs", "sm"].map(size => shadowAlias(`inset-shadow-${size}`))),
  ...Object.fromEntries(Object.entries(novaRadius).map(([size, value]) =>
    [`radius-${size}`, `var(--nova-radius-${size}, ${value})`])),
};

export function palette() {
  const values: Record<string, string> = {};
  for (const [, family, level] of inventory) {
    const key = anchors[family];
    const stop = Number(level);
    const amount = tintByStop[stop];
    assert(key && amount !== undefined, `Unknown Tailwind color ${family}-${level}`);
    const base = `--color-${family}-500`;
    const end = stop < 500 ? "#fff" : "#000";
    values[`--color-${family}-${level}`] = amount === 0 ? references[key]
      : `color-mix(in oklab,${end} ${amount}%,var(${base}))`;
  }
  assert.equal(Object.keys(values).length, Object.keys(anchors).length * Object.keys(tintByStop).length);
  return values;
}

// CSS variables for native px-(--space-x-md) etc. Keep --spacing and --container-* intact.
const sizes = {
  "2xs": "XXS", xs: "XS", "sm-nudge": "SNudge", sm: "S", "md-nudge": "MNudge",
  md: "M", lg: "L", xl: "XL", "2xl": "XXL", "3xl": "XXXL",
} as const;
// Outside a provider, preserve Nova's existing standalone utility metrics.
export const defaults: Record<string, string> = {
  "--duration-fast": webLightTheme.durationFast,
  "--duration-normal": webLightTheme.durationNormal,
  "--duration-slow": webLightTheme.durationSlow,
  "--stroke-thin": webLightTheme.strokeWidthThin,
  "--stroke-thick": webLightTheme.strokeWidthThick,
};
const spaces: Record<string, string> = {};
for (const [size, suffix] of Object.entries(sizes)) {
  for (const [axis, direction] of [["x", "Horizontal"], ["y", "Vertical"]] as const) {
    const key = `spacing${direction}${suffix}` as const;
    const name = `--space-${axis}-${size}`;
    defaults[name] = `${parseFloat(webLightTheme[key]) / 16}rem`;
    spaces[name] = references[key];
  }
}

const levels = {
  xs: "Base200", sm: "Base300", base: "Base400", lg: "Base500", xl: "Base600",
  "2xl": "Hero700", "3xl": "Hero800", "4xl": "Hero900", "5xl": "Hero1000",
} as const;
const typography: Record<string, string> = {};
for (const [size, level] of Object.entries(levels)) {
  typography[`--text-${size}`] = references[`fontSize${level}`];
  typography[`--text-${size}--line-height`] = references[`lineHeight${level}`];
}
for (const [size, factor] of Object.entries({ "6xl": 1.25, "7xl": 1.5, "8xl": 2, "9xl": 2.5 })) {
  typography[`--text-${size}`] = `calc(${references.fontSizeHero1000} * ${factor})`;
  typography[`--text-${size}--line-height`] = `calc(${references.lineHeightHero1000} * ${factor})`;
}

const stroke = references.strokeWidthThin;
// Fluent has no inset elevation scale. Keep the existing 0/2/4 blur steps in thin strokes.
const inset = (steps: number) =>
  `inset 0 ${stroke} calc(${stroke} * ${steps}) ${references.colorNeutralShadowKey}`;
export const tailwindTokens: Record<string, string> = {
  ...spaces, ...typography,
  "--font-weight-thin": `max(1, calc(${references.fontWeightRegular} - 300))`,
  "--font-weight-extralight": `max(1, calc(${references.fontWeightRegular} - 200))`,
  "--font-weight-light": `max(1, calc(${references.fontWeightRegular} - 100))`,
  "--font-weight-extrabold": `min(1000, calc(${references.fontWeightBold} + 100))`,
  "--font-weight-black": `min(1000, calc(${references.fontWeightBold} + 200))`,
  "--font-weight-normal": references.fontWeightRegular,
  "--font-weight-medium": references.fontWeightMedium,
  "--font-weight-semibold": references.fontWeightSemibold,
  "--font-weight-bold": references.fontWeightBold,
  "--ease-in": references.curveAccelerateMid,
  "--ease-out": references.curveDecelerateMid,
  "--ease-in-out": references.curveEasyEase,
  "--default-transition-duration": references.durationNormal,
  "--default-transition-timing-function": references.curveEasyEase,
  "--animate-spin": `spin calc(2 * ${references.durationUltraSlow}) ${references.curveLinear} infinite`,
  "--animate-ping": `ping calc(2 * ${references.durationUltraSlow}) ${references.curveDecelerateMid} infinite`,
  "--animate-pulse": `pulse calc(4 * ${references.durationUltraSlow}) ${references.curveEasyEase} infinite`,
  "--animate-bounce": `bounce calc(2 * ${references.durationUltraSlow}) infinite`,
  "--duration-fast": references.durationFast,
  "--duration-normal": references.durationNormal,
  "--duration-slow": references.durationSlow,
  "--stroke-thin": stroke,
  "--stroke-thick": references.strokeWidthThick,
  "--nova-inset-shadow-2xs": inset(0),
  "--nova-inset-shadow-xs": inset(2),
  "--nova-inset-shadow-sm": inset(4),
};
