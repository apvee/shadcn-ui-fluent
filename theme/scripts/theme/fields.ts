import { slots } from "./slots.ts";

export const fields = "input textarea input-group select-trigger native-select combobox-chips questionnaire-input input-otp-slot";
export const field = slots(fields);
export const frame = `:where(${field})`;
// Fluent Select always keeps its bottom stroke on hover. Dropdown and Combobox do so only when underlined.
const steadyBottom = '[data-slot="native-select"], .fluent-field-underline:is([data-slot="select-trigger"], [data-slot="combobox-chips"], [data-slot="input-group"]:has(> input[role="combobox"]))';
export const labels = slots("label field-label");

export const fieldComponents = {
  [field]: {
    "--nova-field-stroke": "var(--border)",
    "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessible)",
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
  },
  [`${field}:hover:not(:where(${steadyBottom}))`]: {
    "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessibleHover)",
  },
  [`${field}:is(:focus-within, [aria-expanded="true"], [data-active="true"])`]: {
    "--nova-field-stroke": "var(--colorNeutralStroke1Pressed)",
    "--nova-field-stroke-bottom": "var(--colorNeutralStrokeAccessiblePressed)",
    "--nova-field-line-width": "100%",
    "--nova-field-line-duration": "var(--duration-normal)",
    "--nova-field-line-easing": "var(--ease-out)",
  },
  [`${field}:is([aria-invalid="true"], :has(> [aria-invalid="true"]))`]: {
    color: "var(--foreground)",
    "--nova-field-stroke": "var(--colorPaletteRedBorder2)",
    "--nova-field-ring": "var(--colorPaletteRedBorder2)",
    "--destructive": "var(--colorPaletteRedBorder2)",
    "--nova-field-stroke-bottom": "var(--colorPaletteRedBorder2)",
  },
  [`${field}:is(:disabled, [data-disabled], :has(> input:disabled, > textarea:disabled))`]: {
    "--nova-field-stroke": "var(--colorNeutralStrokeDisabled)",
    "--muted-foreground": "var(--colorNeutralForegroundDisabled)",
    "--nova-field-stroke-bottom": "var(--colorNeutralStrokeDisabled)",
    color: "var(--colorNeutralForegroundDisabled)",
  },
  '.fluent [data-slot="field-error"]': { "--destructive": "var(--colorPaletteRedForeground1)" },
  [labels]: { color: "var(--foreground)" },
  [`.fluent [data-slot="field"][data-orientation="vertical"] > :is([data-slot="field-label"], [data-slot="label"]):not(.sr-only, :has(> [data-slot="field"]))`]: {
    "padding-block": "var(--spacingVerticalXXS)",
  },
};

export const fieldUtilities = {
  [`${frame}.transition-colors`]: {
    transition:
      "background-size var(--nova-field-line-duration) var(--nova-field-line-easing), background-color var(--duration-normal), border-color var(--duration-normal)",
  },
  [`${frame}[class~="focus-visible:border-ring"]:focus-visible`]: {
    "border-color": "var(--nova-field-stroke)",
    "border-bottom-color": "transparent",
  },
  [`${frame}[class~="focus-visible:ring-3"][class~="focus-visible:ring-ring/50"]:focus-visible:not(.bg-none)`]: {
    "@apply ring-0": {},
  },
  [`${frame}[class~="aria-invalid:ring-3"][class~="aria-invalid:ring-destructive/20"][aria-invalid="true"]:where(:not(.bg-none:focus-visible))`]: {
    "@apply ring-0": {},
  },
  [`${frame}[class~="disabled:bg-input/50"]:disabled`]: { "background-color": "transparent" },
  [`${frame}[class~="dark:disabled:bg-input/80"]:is(.dark *):disabled`]: { "background-color": "transparent" },
  [`:where(${slots(fields + " input-group-control")})[class~="disabled:opacity-50"]:disabled`]: { opacity: "1" },
  '.fluent [data-slot="input-group"][class~="has-disabled:[&:not(:has([popover]_:disabled))]:opacity-50"]:has(> :disabled)': {
    opacity: "1",
  },
  '.fluent [data-slot="input-group"]:focus-within:has(> [data-slot="input-group-control"]:focus-visible):not(.bg-none)':
    { "@apply ring-0": {} },
  '.fluent [data-slot="input-group"]:focus-within:has(> [data-slot="input-group-control"]:focus-visible):not(.bg-none, .fluent-field-underline, .fluent-field-filled-lighter, .fluent-field-filled-darker)':
    { "border-color": "var(--nova-field-stroke)" },
};
