import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { tokenManifest, type Token } from "./fluent-tokens.ts";

// Local aliases are resolved again at every provider boundary.
export const ref = (key: Token) => `var(--fluent-${key})`;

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
} satisfies Record<string, Token>;
const tintByStop: Record<number, number> = {
  50: 95, 100: 90, 200: 76, 300: 55, 400: 28, 500: 0,
  600: 13, 700: 28, 800: 45, 900: 62, 950: 78,
};

const tailwind = readFileSync(new URL(import.meta.resolve("tailwindcss/theme.css")), "utf8");
const inventory = [...tailwind.matchAll(/--color-([a-z]+)-(\d+):/g)];
const anchors: Record<string, Token> = hueAnchors;

export function palette() {
  const values: Record<string, string> = {};
  for (const [, family, level] of inventory) {
    const key = anchors[family];
    const stop = Number(level);
    const amount = tintByStop[stop];
    assert(key && amount !== undefined, `Unknown Tailwind color ${family}-${level}`);
    const base = `--color-${family}-500`;
    const end = stop < 500 ? "white" : "black";
    values[`--color-${family}-${level}`] = amount === 0 ? ref(key)
      : `color-mix(in oklab, var(${base}), ${end} ${amount}%)`;
  }
  assert.equal(Object.keys(values).length, Object.keys(anchors).length * Object.keys(tintByStop).length);
  return values;
}

// CSS variables for native px-(--space-x-md) etc. Keep --spacing and --container-* intact.
const sizes = {
  "2xs": "XXS", xs: "XS", "sm-nudge": "SNudge", sm: "S", "md-nudge": "MNudge",
  md: "M", lg: "L", xl: "XL", "2xl": "XXL", "3xl": "XXXL",
} as const;
export const defaults: Record<string, string> = {
  "--duration-fast": "150ms", "--duration-normal": "200ms", "--duration-slow": "300ms",
  "--stroke-thin": "1px", "--stroke-thick": "2px",
};
const spaces: Record<string, string> = {};
for (const [size, suffix] of Object.entries(sizes)) {
  for (const [axis, direction] of [["x", "Horizontal"], ["y", "Vertical"]] as const) {
    const key = `spacing${direction}${suffix}` as const;
    const name = `--space-${axis}-${size}`;
    defaults[name] = `${parseFloat(tokenManifest[key].light) / 16}rem`;
    spaces[name] = ref(key);
  }
}

const levels = {
  xs: "Base200", sm: "Base300", base: "Base400", lg: "Base500", xl: "Base600",
  "2xl": "Hero700", "3xl": "Hero800", "4xl": "Hero900", "5xl": "Hero1000",
} as const;
const typography: Record<string, string> = {};
for (const [size, level] of Object.entries(levels)) {
  typography[`--text-${size}`] = ref(`fontSize${level}`);
  typography[`--text-${size}--line-height`] = ref(`lineHeight${level}`);
}
for (const [size, factor] of Object.entries({ "6xl": 1.25, "7xl": 1.5, "8xl": 2, "9xl": 2.5 })) {
  typography[`--text-${size}`] = `calc(${ref("fontSizeHero1000")} * ${factor})`;
  typography[`--text-${size}--line-height`] = `calc(${ref("lineHeightHero1000")} * ${factor})`;
}

const stroke = ref("strokeWidthThin");
const inset = (blur: Token) => `inset 0 ${stroke} ${ref(blur)} ${ref("colorNeutralShadowKey")}`;
export const tailwindTokens: Record<string, string> = {
  ...spaces, ...typography,
  "--font-weight-thin": `max(1, calc(${ref("fontWeightRegular")} - 300))`,
  "--font-weight-extralight": `max(1, calc(${ref("fontWeightRegular")} - 200))`,
  "--font-weight-light": `max(1, calc(${ref("fontWeightRegular")} - 100))`,
  "--font-weight-extrabold": `min(1000, calc(${ref("fontWeightBold")} + 100))`,
  "--font-weight-black": `min(1000, calc(${ref("fontWeightBold")} + 200))`,
  "--font-weight-normal": ref("fontWeightRegular"),
  "--font-weight-medium": ref("fontWeightMedium"),
  "--font-weight-semibold": ref("fontWeightSemibold"),
  "--font-weight-bold": ref("fontWeightBold"),
  "--ease-in": ref("curveAccelerateMid"),
  "--ease-out": ref("curveDecelerateMid"),
  "--ease-in-out": ref("curveEasyEase"),
  "--default-transition-duration": ref("durationNormal"),
  "--default-transition-timing-function": ref("curveEasyEase"),
  "--animate-spin": `spin calc(2 * ${ref("durationUltraSlow")}) ${ref("curveLinear")} infinite`,
  "--animate-ping": `ping calc(2 * ${ref("durationUltraSlow")}) ${ref("curveDecelerateMid")} infinite`,
  "--animate-pulse": `pulse calc(4 * ${ref("durationUltraSlow")}) ${ref("curveEasyEase")} infinite`,
  "--animate-bounce": `bounce calc(2 * ${ref("durationUltraSlow")}) infinite`,
  "--duration-fast": ref("durationFast"),
  "--duration-normal": ref("durationNormal"),
  "--duration-slow": ref("durationSlow"),
  "--stroke-thin": stroke,
  "--stroke-thick": ref("strokeWidthThick"),
  "--nova-inset-shadow-2xs": inset("borderRadiusNone"),
  "--nova-inset-shadow-xs": inset("spacingHorizontalXXS"),
  "--nova-inset-shadow-sm": inset("spacingHorizontalXS"),
};
