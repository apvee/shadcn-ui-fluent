import { tokens as references, type Theme } from "@fluentui/react-theme";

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

const levels = {
  xs: "Base200", sm: "Base300", base: "Base400", lg: "Base500", xl: "Base600",
  "2xl": "Hero700", "3xl": "Hero800", "4xl": "Hero900",
} as const;
const typography: Record<string, string> = {};
for (const [size, level] of Object.entries(levels)) {
  typography[`--text-${size}`] = references[`fontSize${level}`];
  typography[`--text-${size}--line-height`] = references[`lineHeight${level}`];
}

export const tailwindTokens: Record<string, string> = {
  ...typography,
  "--font-weight-normal": references.fontWeightRegular,
  "--font-weight-medium": references.fontWeightMedium,
  "--font-weight-semibold": references.fontWeightSemibold,
  "--font-weight-bold": references.fontWeightBold,
  "--ease-in": references.curveAccelerateMid,
  "--ease-out": references.curveDecelerateMid,
  "--ease-in-out": references.curveEasyEase,
  "--default-transition-duration": references.durationNormal,
  "--default-transition-timing-function": references.curveEasyEase,
  "--duration-normal": references.durationNormal,
  "--stroke-thin": references.strokeWidthThin,
  "--stroke-thick": references.strokeWidthThick,
};
