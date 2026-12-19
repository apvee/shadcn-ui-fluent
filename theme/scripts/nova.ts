import { tokens } from "@fluentui/react-theme";
import { radius, semanticTokens, tailwindTokens } from "./tailwind.ts";

// Bind values at each provider so portals and nested brands resolve their own theme.
const variables = {
  ...Object.fromEntries(
    Object.entries(tailwindTokens).filter(
      ([key]) =>
        !/^--(nova-|space-|animate-|text-[6-9]xl|font-weight-(thin|extralight|light|extrabold|black))/.test(key),
    ),
  ),
  ...Object.fromEntries(Object.entries(semanticTokens).map(([role, token]) => ["--" + role, tokens[token]])),
  "--radius": tokens.borderRadiusXLarge,
  ...Object.fromEntries(Object.entries(radius).map(([size, value]) => ["--radius-" + size, value])),
};

function slots(names: string) {
  return (
    ".fluent :is(" +
    names
      .split(" ")
      .map((name) => `[data-slot="${name}"]`)
      .join(", ") +
    ")"
  );
}

const field = slots("input textarea input-group select-trigger native-select combobox-chips");
const frame = `:where(${field})`;
const menu = slots("dropdown-menu-item context-menu-item command-item select-item combobox-item");
const button = String.raw`:where(.fluent) .group\/button`;
const tabs = '.fluent [data-slot="tabs-list"][data-variant="line"] > [data-slot="tabs-trigger"]';
const calendar = '.fluent [data-slot="calendar"]';
const today = `${calendar} [data-today="true"]:not([data-outside]) > button:enabled`;

export const css = {
  "@utility border-input": {
    [`&${frame}`]: { "border-block-end-color": "var(--nova-field-stroke-bottom)" },
  },
  ":is(.fluent, .fluent .fui-FluentProvider, .fluent [data-token-boundary])": variables,
  "@layer components": {
    [field]: {
      "--nova-field-stroke": "var(--border)",
      "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessible)",
      "--nova-field-surface": "var(--background)",
      "--nova-field-ink": "var(--foreground)",
      "--nova-field-placeholder": "var(--colorNeutralForeground4)",
      "--nova-field-ring": "var(--colorCompoundBrandStroke)",
      "--nova-field-line-width": "0%",
      "--nova-field-line-duration": "var(--durationUltraFast)",
      "--nova-field-line-easing": "var(--ease-in)",
      "--input": "var(--nova-field-stroke)",
      "--muted-foreground": "var(--colorNeutralForeground4)",
      "background-image": "linear-gradient(var(--nova-field-ring), var(--nova-field-ring))",
      "background-size": "var(--nova-field-line-width) var(--stroke-thick)",
      "background-repeat": "no-repeat",
      "background-position": "center bottom",
      "background-origin": "border-box",
    },
    [`${field}:hover`]: {
      "--nova-field-stroke": "var(--colorNeutralStroke1Hover)",
      "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessibleHover)",
    },
    [`${field}:focus-within`]: {
      "--nova-field-stroke": "var(--colorNeutralStroke1Pressed)",
      "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessiblePressed)",
      "--nova-field-line-width": "100%",
      "--nova-field-line-duration": "var(--duration-normal)",
      "--nova-field-line-easing": "var(--ease-out)",
    },
    [`${field}[aria-expanded="true"]`]: {
      "--nova-field-stroke": "var(--colorNeutralStroke1Pressed)",
      "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessiblePressed)",
      "--nova-field-line-width": "100%",
      "--nova-field-line-duration": "var(--duration-normal)",
      "--nova-field-line-easing": "var(--ease-out)",
    },
    [`${field}:is([aria-invalid="true"], :has(> [aria-invalid="true"]))`]: {
      "--nova-field-ring": "var(--colorPaletteRedBorder2)",
      "--destructive": "var(--colorPaletteRedBorder2)",
      "--nova-field-stroke-bottom": "var(--colorPaletteRedBorder2)",
    },
    [`${field}:is(:disabled, [data-disabled], :has(> input:disabled, > textarea:disabled))`]: {
      "--nova-field-stroke": "var(--colorNeutralStrokeDisabled)",
      "--nova-field-stroke-bottom": "var(--colorNeutralStrokeDisabled)",
      color: "var(--colorNeutralForegroundDisabled)",
    },
    '.fluent [data-slot="field-error"]': { color: "var(--colorPaletteRedForeground1)" },
    '.fluent :is([data-slot="field"], [data-slot="field-content"])': { "row-gap": "var(--spacingVerticalXXS)" },
    '.fluent :is([data-slot="field-description"], [data-slot="field-error"])': {
      "font-size": "var(--text-xs)",
      "line-height": "var(--text-xs--line-height)",
    },
    [`${button}.bg-secondary`]: { "--secondary": "var(--background)" },
    [`${button}:disabled`]: {
      "--primary": "var(--colorNeutralBackgroundDisabled)",
      "--primary-foreground": "var(--colorNeutralForegroundDisabled)",
      "--secondary": "var(--colorNeutralBackgroundDisabled)",
      "--secondary-foreground": "var(--colorNeutralForegroundDisabled)",
    },
    '.fluent [data-slot="card"]': { "@apply shadow-(--shadow4)": {} },
    '.fluent [data-slot="dialog-content"]': { "@apply shadow-(--shadow64)": {} },
    '.fluent [data-slot="alert-dialog-content"]': { "@apply shadow-(--shadow64)": {} },
    '.fluent [data-slot="alert"]': {
      "--card": "var(--muted)",
      "--card-foreground": "var(--foreground)",
      "padding-inline-start": "var(--spacingHorizontalM)",
    },
    '.fluent [data-slot="alert"]:is(.text-destructive, [data-intent="error"])': {
      "--card": "var(--colorStatusDangerBackground1)",
      "--destructive": "var(--foreground)",
      "border-color": "var(--colorStatusDangerBorder1)",
    },
    '.fluent [data-slot="alert"][data-intent="warning"]': {
      "--card": "var(--colorStatusWarningBackground1)",
      "--destructive": "var(--foreground)",
      "border-color": "var(--colorStatusWarningBorder1)",
    },
    '.fluent [data-slot="alert"][data-intent="success"]': {
      "--card": "var(--colorStatusSuccessBackground1)",
      "--destructive": "var(--foreground)",
      "border-color": "var(--colorStatusSuccessBorder1)",
    },
    '.fluent [data-slot="table"]': {
      "--nova-table-height": "44px",
      "--nova-table-stroke": "var(--stroke-thin)",
      color: "var(--foreground)",
      "font-size": "var(--text-sm)",
      "line-height": "var(--text-sm--line-height)",
    },
    '.fluent [data-slot="table-cell"]': { height: "calc(var(--nova-table-height) + var(--nova-table-stroke))" },
    '.fluent [data-slot="table-row"]': { "border-color": "var(--colorNeutralStroke2)" },
    '.fluent [data-slot="table-row"][data-state="selected"]': {
      "--muted": "var(--colorBrandBackground2)",
      "border-color": "var(--colorTransparentStrokeInteractive)",
    },
    [`${tabs}::after`]: { "--foreground": "var(--ring)" },
    [`${tabs}:hover::after`]: { "--foreground": "var(--colorCompoundBrandStrokeHover)" },
    [`${tabs}:active::after`]: { "--foreground": "var(--colorCompoundBrandStrokePressed)" },
    [menu]: {
      "--accent": "var(--colorNeutralBackground1Hover)",
      "--accent-foreground": "var(--colorNeutralForeground2Hover)",
    },
    [`${menu}[data-variant="destructive"]`]: { "--destructive": "var(--colorStatusDangerForeground2)" },
    [`${menu}[data-highlighted]`]: { "background-color": "var(--accent)" },
    [`${calendar} [data-range-middle="true"]`]: {
      "--muted": "var(--colorBrandBackgroundInvertedSelected)",
      "--foreground": "var(--colorNeutralForeground1Static)",
    },
    [`${calendar} [data-selected-single="true"]`]: {
      "--primary": "var(--colorBrandBackgroundInvertedSelected)",
      "--primary-foreground": "var(--colorNeutralForeground1Static)",
    },
    [`${calendar} [data-selected-single="true"]::after`]: {
      position: "absolute",
      inset: "0",
      border: "var(--stroke-thin) solid var(--colorBrandStroke1)",
      "border-radius": "inherit",
      content: '""',
      "pointer-events": "none",
    },
    [`${calendar} [data-today="true"]:not([data-selected="true"])`]: { "--muted": "transparent" },
    [`${button}[class~="aria-expanded:bg-muted"]:not(.border-border)`]: {
      color: "var(--colorNeutralForeground2)",
    },
    '.fluent [data-slot="input-group"]': { "background-color": "var(--background)" },
    [`${field}:is(:disabled, [data-disabled])`]: { "--muted-foreground": "var(--colorNeutralForegroundDisabled)" },
  },
  "@layer utilities": {
    [`${frame}.transition-colors`]: {
      transition:
        "background-size var(--nova-field-line-duration) var(--nova-field-line-easing), background-color var(--duration-normal), border-color var(--duration-normal)",
    },
    [`${frame}.bg-transparent`]: { "background-color": "var(--background)" },
    [`${frame}[class~="dark:bg-input/30"]:is(.dark *)`]: { "background-color": "var(--background)" },
    [`${frame}[class~="focus-visible:border-ring"]:focus-visible`]: {
      "border-color": "var(--nova-field-stroke)",
      "border-bottom-color": "transparent",
    },
    [`${frame}[class~="focus-visible:ring-3"][class~="focus-visible:ring-ring/50"]:focus-visible:not(.bg-none)`]: {
      "@apply ring-0": {},
    },
    [`${frame}[class~="aria-invalid:ring-3"][class~="aria-invalid:ring-destructive/20"][aria-invalid="true"]`]: {
      "@apply ring-0": {},
    },
    [`${frame}[class~="disabled:bg-input/50"]:disabled`]: { "background-color": "transparent" },
    [`${frame}[class~="dark:disabled:bg-input/80"]:is(.dark *):disabled`]: { "background-color": "transparent" },
    [`${frame}[class~="disabled:opacity-50"]:disabled`]: { opacity: "1" },
    '.fluent [data-slot="input-group"]:focus-within:has(> [data-slot="input-group-control"]:focus-visible):not(.bg-none)':
      { "@apply ring-0": {}, "border-color": "var(--nova-field-stroke)" },
    [`${button}.transition-all`]: {
      "transition-property": "background, border, color",
      "transition-duration": "var(--durationFaster)",
      "transition-timing-function": "var(--default-transition-timing-function)",
    },
    [`${button}[class~="active:not-aria-[haspopup]:translate-y-px"]:active:not([aria-haspopup])`]: {
      translate: "none",
    },
    [`${button}.bg-primary[class~="hover:bg-primary/80"]:hover`]: {
      "background-color": "var(--colorBrandBackgroundHover)",
    },
    [`${button}.bg-primary[class~="hover:bg-primary/80"]:active`]: {
      "background-color": "var(--colorBrandBackgroundPressed)",
    },
    [`${button}.bg-secondary.border-transparent`]: { "border-color": "var(--border)" },
    [`${button}.border-border.bg-background`]: { "background-color": "transparent" },
    [`${button}.border-border[class~="dark:bg-input/30"]:is(.dark *)`]: { "background-color": "transparent" },
    [`${button}.border-border[class~="dark:border-input"]:is(.dark *)`]: { "border-color": "var(--border)" },
    [`${button}.border-border[class~="hover:bg-muted"]:hover`]: {
      "background-color": "var(--colorTransparentBackgroundHover)",
      "border-color": "var(--colorNeutralStroke1Hover)",
    },
    [`${button}[class~="disabled:opacity-50"]:disabled`]: { opacity: "1" },
    [`${button}[class~="focus-visible:ring-3"][class~="focus-visible:ring-ring/50"]:focus-visible`]: {
      "@apply ring-1 ring-ring": {},
    },
    ':where(.fluent :is([data-slot="popover-content"], [data-slot="dropdown-menu-content"], [data-slot="select-content"], [data-slot="combobox-content"], [data-slot="context-menu-content"])).shadow-md':
      { "@apply shadow-(--shadow8)": {} },
    ':where(.fluent :is([data-slot="card"], [data-slot="dialog-content"], [data-slot="alert-dialog-content"]))[class~="ring-foreground/10"]':
      { "@apply ring-transparent": {} },
    ':where(.fluent :is([data-slot="dialog-overlay"], [data-slot="alert-dialog-overlay"]))[class~="bg-black/10"]':
      { "background-color": "var(--colorBackgroundOverlay)", "backdrop-filter": "none" },
    ':where(.fluent [data-slot="badge"]).rounded-4xl': { "border-radius": "var(--radius-md)" },
    ':where(.fluent [data-slot="alert-title"]).font-medium': { "font-weight": "var(--fontWeightSemibold)" },
    ':where(.fluent [data-slot="alert"])[class~="px-2.5"]': {
      "padding-inline-start": "var(--spacingHorizontalM)",
    },
    ':where(.fluent [data-slot="table-row"])[class~="hover:bg-muted/50"]:hover': {
      "background-color": "var(--accent)",
    },
    ':where(.fluent [data-slot="table-head"]).h-10': { height: "32px" },
    ':where(.fluent [data-slot="table-head"]).font-medium': { "font-weight": "var(--fontWeightRegular)" },
    ':where(.fluent [data-slot="table-head"]).text-left': { "text-align": "start" },
    '.fluent [data-slot="table-body"] > tr.border-b:last-child': {
      "border-bottom-width": "var(--nova-table-stroke)",
    },
    [`${frame}[class~="dark:aria-invalid:border-destructive/50"]:is(.dark *)[aria-invalid="true"]`]: {
      "border-color": "var(--colorPaletteRedBorder2)",
    },
  },
  "@media (forced-colors: none)": {
    [today]: { color: "var(--primary-foreground)", "font-weight": "var(--font-weight-semibold)" },
    [`${today}::before`]: {
      position: "absolute",
      top: "50%",
      left: "50%",
      "z-index": "-1",
      width: "min(20px, 100%)",
      "aspect-ratio": "1",
      transform: "translate(-50%, -50%)",
      "border-radius": "50%",
      "background-color": "var(--primary)",
      content: '""',
      "pointer-events": "none",
    },
  },
  "@media (prefers-reduced-motion: reduce)": {
    [field]: { transition: "none" },
    [button]: { "transition-duration": "0s" },
  },
  "@media (forced-colors: active)": {
    [field]: { "background-image": "none", "border-color": "ButtonText" },
    [`${field}:focus-within`]: { outline: "2px solid Highlight", "outline-offset": "2px" },
    '.fluent [data-slot="table-row"][data-state="selected"]': {
      outline: "1px solid Highlight",
      "outline-offset": "-1px",
    },
  },
};
