import { tokens, typographyStyles } from "@fluentui/react-theme";

type Role = keyof typeof typographyStyles;
function text(role: Role) {
  const { fontSize, fontFamily, fontWeight, lineHeight } = typographyStyles[role];
  return { "font-family": fontFamily, "font-size": fontSize, "font-weight": fontWeight, "line-height": lineHeight };
}

// Keep the document scale opt-in. Component headings and host pages retain their own metrics.
const prose = {
  h1: "title1", h2: "title2", h3: "title3", h4: "subtitle1", h5: "subtitle2", h6: "body1Strong",
  "p, blockquote, ul, ol, dl, table, td": "body1",
  "strong, b, dt, th": "body1Strong",
  "small, figcaption, caption": "caption1",
} as const;

const enabled = ':not(:disabled, [aria-disabled="true"], [data-disabled]:not([data-disabled="false"]))';

export const customUtilities = {
  ...Object.fromEntries(Object.entries({ success: "Success", warning: "Warning", error: "Danger" }).map(([name, status]) => [
    "@utility fluent-status-" + name, { ".fluent &": {
      color: `var(--colorStatus${status}Foreground2)`,
      "background-color": `var(--colorStatus${status}Background1)`,
      border: `var(--stroke-thin) solid var(--colorStatus${status}Border1)`,
    } },
  ])),
  "@utility fluent-border-subtle": { ".fluent &": { "border-color": tokens.colorNeutralStroke2 } },
  "@utility fluent-border-interactive": {
    ".fluent &": { "border-color": tokens.colorNeutralStroke1 },
    [`.fluent &${enabled}:hover`]: { "border-color": tokens.colorNeutralStroke1Hover },
    [`.fluent &${enabled}:active`]: { "border-color": tokens.colorNeutralStroke1Pressed },
  },
  "@utility fluent-link": {
    ".fluent &[href]": { color: tokens.colorBrandForegroundLink, "text-decoration": "underline" },
    [`.fluent &[href]${enabled}:hover`]: { color: tokens.colorBrandForegroundLinkHover },
    [`.fluent &[href]${enabled}:active`]: { color: tokens.colorBrandForegroundLinkPressed },
  },
  ...Object.fromEntries(["", "-subtle"].map(suffix => {
    const background = suffix ? "SubtleBackground" : "NeutralBackground1";
    const ink = suffix ? "NeutralForeground2" : "NeutralForeground1";
    return ["@utility fluent-interactive" + suffix, {
      ".fluent &": { color: `var(--color${ink})`, "background-color": `var(--color${background})` },
      [`.fluent &${enabled}:hover`]: { color: `var(--color${ink}Hover)`, "background-color": `var(--color${background}Hover)` },
      [`.fluent &${enabled}:active`]: { color: `var(--color${ink}Pressed)`, "background-color": `var(--color${background}Pressed)` },
      [`.fluent &:not(${enabled})`]: { color: tokens.colorNeutralForegroundDisabled, "background-color": tokens.colorNeutralBackgroundDisabled },
    }];
  })),
  ...Object.fromEntries(["", "-inset"].map(suffix => [
    "@utility fluent-focus" + suffix,
    { ".fluent &:focus-visible": { outline: "var(--stroke-thick) solid var(--colorStrokeFocus2)", "outline-offset": suffix ? "calc(-1 * var(--stroke-thick))" : "var(--stroke-thick)" } },
  ])),
  ...Object.fromEntries((Object.keys(typographyStyles) as Role[]).map(role => [
    "@utility fluent-type-" + role.replace(/[A-Z0-9]/g, part => "-" + part.toLowerCase()),
    { ".fluent &": text(role) },
  ])),
  "@utility fluent-typography": {
    ...Object.fromEntries(Object.entries(prose).map(([selector, role]) => [
      `.fluent & :is(${selector})`, text(role),
    ])),
    ".fluent & p.text-xl": text("body2"),
    ".fluent & div.text-lg.font-semibold": text("subtitle2"),
    ".fluent & :is(code, pre, kbd)": { ...text("body1"), "font-family": tokens.fontFamilyMonospace },
  },
  ...Object.fromEntries(Object.entries({
    brand: tokens.colorBrandForeground1,
    success: tokens.colorStatusSuccessForeground1,
    warning: tokens.colorStatusWarningForeground2,
    error: tokens.colorStatusDangerForeground1,
    invalid: tokens.colorPaletteRedForeground1,
  }).map(([intent, color]) => ["@utility fluent-foreground-" + intent, { ".fluent &": { color } }])),
  "@utility fluent-surface-brand-subtle": {
    ".fluent &": { "background-color": tokens.colorBrandBackground2, color: tokens.colorBrandForeground2 },
  },
  "@utility fluent-surface-inverted": {
    ".fluent &": { "background-color": tokens.colorNeutralBackgroundInverted, color: tokens.colorNeutralForegroundInverted },
  },
};

const frame = (appearance: string) =>
  `.fluent :is(.fluent-field-${appearance}, .fluent-field-${appearance}[data-slot="native-select-wrapper"] > select)`;
const underline = frame("underline");
const regularFrame = ':is(:focus-within, [aria-expanded="true"], :not([aria-invalid="true"], :has(> [aria-invalid="true"])))';
const inverted = '.fluent [data-slot="toast"].fluent-toast-inverted';

export const appearanceUtilities = {
  ':where(.fluent [data-slot="toast"]).rounded-2xl': { "border-radius": "var(--radius)" },
  // Nova draws the arrow with the same foreground variable as the popup.
  '.fluent [data-slot="tooltip-content"]': {
    "--foreground": tokens.colorNeutralBackground1, "--background": tokens.colorNeutralForeground1,
    filter: "drop-shadow(0 0 2px var(--colorNeutralShadowAmbient)) drop-shadow(0 4px 8px var(--colorNeutralShadowKey))",
  },
  '.fluent [data-slot="tooltip-content"].fluent-tooltip-inverted': {
    "--foreground": tokens.colorNeutralBackgroundInverted, "--background": tokens.colorNeutralForegroundInverted,
  },
  // Match Nova's popover exclusion so its invalid ring cannot win after blur.
  '.fluent [data-slot="input-group"]:has(> [data-slot="input-group-control"][aria-invalid="true"]):not(.bg-none, :focus-within):not(:has([popover] [data-slot][aria-invalid="true"])), .fluent [data-slot="combobox-chips"]:has(> [data-slot="combobox-chip-input"][aria-invalid="true"]):not(.bg-none, :focus-within)': {
    "@apply ring-0": {}, "border-color": "var(--nova-field-stroke)",
    "border-bottom-color": "var(--nova-field-stroke-bottom)",
  },
  [`${underline}:is(${regularFrame}, [data-slot="native-select"], [data-slot="select-trigger"], [data-slot="combobox-chips"], :has(> [role="combobox"])):not([data-slot="native-select-wrapper"])`]: {
    "--nova-field-stroke": "transparent",
    "border-radius": "0", "border-inline-color": "transparent", "border-top-color": "transparent",
    "background-color": "var(--colorTransparentBackground)",
  },
  ...Object.fromEntries(["lighter", "darker"].map(name => [
    `${frame("filled-" + name)}:not([data-slot="native-select-wrapper"])`,
    { "background-color": name === "lighter" ? "var(--background)" : "var(--muted)" },
  ])),
  [`.fluent :is(.fluent-field-filled-lighter, .fluent-field-filled-darker, :is(.fluent-field-filled-lighter, .fluent-field-filled-darker) > select)${regularFrame}`]: {
    "--nova-field-stroke": "transparent", "border-color": "transparent",
  },
  [inverted]: {
    "--popover": tokens.colorNeutralBackgroundInverted,
    "--popover-foreground": tokens.colorNeutralForegroundInverted,
    "--muted-foreground": tokens.colorNeutralForegroundInverted,
    "--foreground": tokens.colorNeutralForegroundInverted,
    "--muted": tokens.colorNeutralBackgroundInvertedHover,
    "--border": tokens.colorTransparentStroke,
  },
  '.fluent [data-slot="toast"].fluent-toast-fade:is([data-starting-style], [data-ending-style]):not([data-swipe-direction])': {
    opacity: "0", transform: "none",
  },
};

// Sonner ships unlayered CSS. Bind the custom properties to each notification, never to the global toaster.
export const sonner = {
  ".fluent [data-sonner-toast]": { "--border-radius": "var(--radius)" },
  ".fluent [data-sonner-toast].fluent-toast-inverted": {
    "--normal-bg": tokens.colorNeutralBackgroundInverted, "--normal-text": tokens.colorNeutralForegroundInverted,
    "--normal-border": tokens.colorTransparentStroke,
    "--gray12": tokens.colorNeutralForegroundInverted, "--gray2": tokens.colorNeutralBackgroundInvertedHover,
  },
  '.fluent [data-sonner-toast].fluent-toast-inverted [data-description]': {
    color: tokens.colorNeutralForegroundInverted,
  },
};
