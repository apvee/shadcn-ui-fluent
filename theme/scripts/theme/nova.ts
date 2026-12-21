import { layoutDefaults, layoutComponents, addonMargins, addonInsets } from "./layout.ts";
import { slots } from "./slots.ts";
import { fields, field, frame, labels, fieldComponents, fieldUtilities } from "./fields.ts";
import { controlComponents, controlUtilities, controlForced, controlMotion, controlAnimations } from "./controls.ts";
import { appearanceUtilities, sonner, customUtilities } from "./appearances.ts";
import { actionComponents, actionUtilities, actionForcedColors } from "./actions.ts";
import { surfaceComponents, surfaceUtilities, tableCellHeight } from "./surfaces.ts";
import { tokens } from "@fluentui/react-theme";
import { semanticTokens, tailwindTokens } from "./tailwind.ts";

// Bind values at each provider so portals and nested brands resolve their own theme.
const variables = {
  ...tailwindTokens,
  ...Object.fromEntries(Object.entries(semanticTokens).map(([role, token]) => ["--" + role, tokens[token]])),
  "--radius": tokens.borderRadiusXLarge,
  "--radius-md": tokens.borderRadiusLarge,
  "--radius-xl": tokens.borderRadius2XLarge,
};

const buttonClass = String.raw`.group\/button`;
const button = `:where(.fluent) ${buttonClass}`;
const calendar = '.fluent [data-slot="calendar"]';
const today = `${calendar} [data-today="true"]:not([data-outside]) > button:enabled`;

const dialogs = slots("dialog-content alert-dialog-content");
const footers = slots("card-footer dialog-footer alert-dialog-footer");
const captions = slots("field-description field-error", "&.fluent");
const activePage = slots("sidebar-menu-button sidebar-menu-sub-button") + ':is([data-active]:not([data-active="false"]), [aria-current="page"])';

const actions = slots("dialog-footer alert-dialog-footer alert-action");
const alert = '.fluent [data-slot="alert"].grid:has(> [data-slot="alert-action"].absolute)';
const mixed = '.fluent [data-slot="checkbox"][aria-checked="mixed"] > [data-slot="checkbox-indicator"]';
const selectionCell = slots("table-head table-cell") + ':has(> [data-slot="checkbox"]:only-child)';
const thumb = '.fluent [data-slot="switch-thumb"]';

// Preserve insertion order within each layer. Later rules can override equally specific defaults.
export const css = {
  ...controlAnimations,
  ...customUtilities,
  ...layoutDefaults,
  // Emit after stock base utilities and before every responsive variant.
  "@utility fluent": {
    "--tw-sort": "forced-color-adjust",
    ':where(&.fluent [data-slot="sidebar"]:not([data-state="collapsed"]) :is([data-slot="sidebar-header"], [data-slot="sidebar-footer"], [data-slot="sidebar-content"] > [data-slot="sidebar-group"])).p-2': {
      "padding-inline": "var(--spacingHorizontalM)",
    },
    ':where(&.fluent [data-slot="input-group-addon"][data-align="inline-start"]).pl-2': { "padding-left": "revert-layer" },
    ':where(&.fluent [data-slot="input-group-addon"][data-align="inline-end"]).pr-2': { "padding-right": "revert-layer" },
    ...Object.fromEntries([5, 6, 7, 8, 9].map(size => [
      `:where(${actions.replace(".fluent", "&.fluent")} > :is(button, [data-slot="badge"])).h-${size}`,
      { "block-size": "auto", "min-block-size": `--spacing(${size})` },
    ])),
    [`:where(${labels.replace(".fluent", "&.fluent")}).font-medium`]: { "font-weight": "var(--font-weight-normal)" },
    [`:where(${labels.replace(".fluent", "&.fluent")}):is(.leading-none, .leading-snug)`]: { "line-height": "var(--text-sm--line-height)" },
    [`:where(${captions}).text-sm`]: {
      "font-size": "var(--text-xs)",
      "line-height": "var(--tw-leading, var(--text-xs--line-height))",
    },
    [`:where(${captions}).leading-normal`]: { "line-height": "var(--text-xs--line-height)" },
    [`:where(${selectionCell.replace(".fluent", "&.fluent")}):is(.px-2, .p-2)`]: { "padding-inline": "0" },
    ':where(&.fluent [data-slot="table-head"]).h-10': { height: tableCellHeight },
    ':where(&.fluent [data-slot="table-head"][aria-sort] > [data-slot="button"]).h-8': { height: "var(--nova-table-height)" },
    ':where(&.fluent [data-slot="table-head"]).font-medium': { "font-weight": "var(--fontWeightRegular)" },
    ':where(&.fluent [data-slot="table-head"]).text-left': { "text-align": "start" },
    ':where(&.fluent [data-slot="badge"]).font-medium': { "font-weight": "var(--font-weight-semibold)" },
    ':where(&.fluent [data-slot="badge"]).rounded-4xl': { "border-radius": "var(--radius-md)" },
    ':where(&.fluent [data-slot="alert-dialog-footer"]).-mx-4': { "margin-inline": "0" },
    ':where(&.fluent [data-slot="alert-dialog-footer"]).-mb-4': { "margin-bottom": "0" },
    [`${frame.replace(".fluent", "&.fluent")}.bg-transparent`]: { "background-color": "var(--background)" },
    [`:where(&.fluent ${buttonClass}.border-border).bg-background`]: { "background-color": "transparent" },
  },
  "@utility bg-*": {
    "--tw-sort": "background-image",
    // Keep the candidate filters on each declaration. Shared filters would
    // also emit the Button rules on fields and on unrelated bg-* variants.
    [`&:where(${field}[class~="dark:bg-input/30"]:is(.dark *))`]: {
      "background-color": 'var(--background, --value("input") --modifier("30"))',
    },
    [`&:where(${slots("select-trigger native-select")}[class~="dark:hover:bg-input/50"]:is(.dark *):hover)`]: {
      "background-color": 'var(--background, --value("input") --modifier("50"))',
    },
    [`&:where(.fluent ${buttonClass}.border-border[class~="dark:bg-input/30"]:is(.dark *))`]: {
      "background-color": 'var(--colorTransparentBackground, --value("input") --modifier("30"))',
    },
    [`&:where(.fluent ${buttonClass}.bg-primary[class~="hover:bg-primary/80"]:hover)`]: {
      "background-color": 'var(--colorBrandBackgroundHover, --value("primary") --modifier("80"))',
    },
  },
  "@utility ring-3": {
    "--tw-sort": "forced-color-adjust",
    [`&:where(.fluent ${buttonClass}[class~="focus-visible:ring-3"][class~="focus-visible:ring-ring/50"]:focus-visible)`]: {
      "@apply ring-1 ring-ring": {},
    },
  },
  "@utility border-input": {
    [`&${frame}`]: { "border-block-end-color": "var(--nova-field-stroke-bottom)" },
  },
  ":is(.fluent, .fluent .fui-FluentProvider, .fluent [data-token-boundary])": variables,
  ...sonner,
  "@layer components": {
    ...layoutComponents,
    '.fluent[data-apvee-section][data-base-ui-portal]': {
      color: "var(--foreground)",
      "font-family": "var(--fontFamilyBase)",
      "font-size": "var(--text-sm)",
      "line-height": "var(--text-sm--line-height)",
    },
    ...fieldComponents,
    [slots("attachment-description bubble-content questionnaire-error trace-line code-block-line")]: {
      "--destructive": "var(--colorStatusDangerForeground2)",
    },
    [`${button}.text-primary.underline-offset-4, .fluent [data-slot="badge"].text-primary.underline-offset-4`]: { "--primary": "var(--colorBrandForegroundLink)" },
    [`${button}.text-destructive, .fluent [data-slot="badge"].text-destructive`]: {
      "--destructive": "var(--colorStatusDangerForeground2)",
    },
    [activePage]: { position: "relative", "--sidebar-accent": "var(--colorNeutralBackground2Selected)" },
    [`${activePage}::before`]: {
      content: '""', position: "absolute", "inset-inline-start": "-6px", "inset-block": "0", "margin-block": "auto",
      width: "4px", height: "20px", "border-radius": "4px", "background-color": "var(--ring)", "pointer-events": "none",
    },
    [`${button}.bg-secondary`]: { "--secondary": "var(--background)" },
    [`${button}:disabled`]: {
      "--primary": "var(--colorNeutralBackgroundDisabled)",
      "--primary-foreground": "var(--colorNeutralForegroundDisabled)",
      "--secondary": "var(--colorNeutralBackgroundDisabled)",
      "--secondary-foreground": "var(--colorNeutralForegroundDisabled)",
    },
    '.fluent [data-slot="card"]': { "@apply shadow-(--shadow4)": {} },
    [dialogs]: {
      "@apply shadow-(--shadow64)": {},
      "max-height": "calc(100dvh - 2rem)",
      overflow: "auto",
      "overflow-wrap": "anywhere",
      "grid-template-columns": "minmax(0, 1fr)",
    },
    [slots("dialog-footer alert-dialog-footer")]: { "flex-wrap": "wrap" },
    '.fluent [data-slot="alert-dialog-description"]': { "--muted-foreground": "var(--foreground)" },
    '.fluent [data-slot="alert-dialog-content"]': { border: "1px solid transparent" },
    '.fluent [data-slot="dialog-header"]:has(~ [data-slot="dialog-close"].absolute):not(.sr-only) > [data-slot="dialog-title"]': { "margin-inline-end": "2.25rem" },
    '.fluent [data-slot="sheet-header"]:has(~ [data-slot="sheet-close"].absolute):not(.sr-only) > [data-slot="sheet-title"]': { "margin-inline-end": "2.5rem" },
    [`${actions} > :is(button, [data-slot="badge"])`]: { "max-width": "100%", "overflow-wrap": "anywhere" },
    '.fluent [data-slot="trace-title"].truncate:has(> .sr-only)': { position: "relative" },
    [mixed]: { width: "8px", height: "8px", "background-color": "currentColor" },
    [`${mixed} > svg`]: { display: "none" },
    [selectionCell]: { width: "--spacing(11)" },
    [`${selectionCell} > [data-slot="checkbox"]`]: { "margin-inline": "auto" },
    ...controlComponents,
    ...surfaceComponents,
    ...actionComponents,
    [`${calendar} [data-range-middle="true"]`]: {
      "--muted": "var(--colorBrandBackgroundInvertedSelected)",
      "--foreground": "var(--colorNeutralForeground1Static)",
    },
    [`${calendar} [data-selected-single="true"]`]: {
      "--muted": "var(--colorBrandBackgroundInvertedSelected)",
      "--foreground": "var(--colorNeutralForeground1Static)",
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
  },
  "@layer utilities": {
    [`${calendar} button[data-selected-single="true"][class~="dark:hover:bg-muted/50"]:is(.dark *):hover`]: {
      "background-color": "var(--primary)",
    },
    ...addonMargins,
    ':where(.fluent [data-slot="trace-line"])[class~="data-[status=pending]:opacity-60"][data-status="pending"]': { opacity: "1" },
    ':where(.fluent [data-slot="trace-description"])[class~="text-muted-foreground/70"]': { color: "var(--muted-foreground)" },
    ':where(.fluent [data-slot="code-block-line"])[class~="bg-destructive/10"]': {
      "background-color": "var(--colorStatusDangerBackground1)",
    },
    ...addonInsets,
    ':where(.fluent [data-slot="dialog-close"].absolute).right-2': { right: "auto", "inset-inline-end": "--spacing(2)" },
    ':where(.fluent [data-slot="sheet-close"].absolute).right-3': { right: "auto", "inset-inline-end": "--spacing(3)" },
    [alert]: { "grid-template-columns": "minmax(0, 1fr) fit-content(50%)", "overflow-wrap": "anywhere" },
    [`${alert}:has(> svg)`]: { "grid-template-columns": "auto minmax(0, 1fr) fit-content(50%)" },
    [`${alert}[class~="has-data-[slot=alert-action]:pr-18"]`]: { "padding-right": "0.625rem" },
    [`${alert} > [data-slot="alert-action"].absolute`]: { position: "static", "grid-column": "-2", "grid-row": "1 / span 2", "min-width": "0" },
    [`:where(${actions} > :is(button, [data-slot="badge"])).whitespace-nowrap`]: { "white-space": "normal" },
    ':where(.fluent [data-slot="field-description"])[class~="nth-last-2:-mt-1"]:nth-last-child(2)': { "margin-block-start": "0" },
    [`:where(${footers}).border-t`]: { "border-top-width": "0" },
    [`:where(${footers})[class~="bg-muted/50"]`]: { "background-color": "transparent" },
    ':where(.fluent [data-slot="alert-dialog-title"]).text-base': {
      "font-size": "var(--text-lg)", "line-height": "var(--text-lg--line-height)",
    },
    ':where(.fluent [data-slot="alert-dialog-title"]).font-medium': { "font-weight": "var(--font-weight-semibold)" },
    ...fieldUtilities,
    [`${button}.transition-all`]: {
      "transition-property": "background, border, color",
      "transition-duration": "var(--durationFaster)",
      "transition-timing-function": "var(--default-transition-timing-function)",
    },
    [`${button}[class~="active:not-aria-[haspopup]:translate-y-px"]:active:not([aria-haspopup])`]: {
      translate: "none",
    },
    [`${button}.bg-primary[class~="hover:bg-primary/80"]:active`]: {
      "background-color": "var(--colorBrandBackgroundPressed)",
    },
    [`${button}.bg-secondary.border-transparent`]: { "border-color": "var(--border)" },
    [`${button}.border-border[class~="dark:border-input"]:is(.dark *)`]: { "border-color": "var(--border)" },
    [`${button}:is(.bg-primary, .bg-secondary)[class~="disabled:opacity-50"]:disabled`]: { opacity: "1" },
    ':where(.fluent :is([data-slot="popover-content"], [data-slot="dropdown-menu-content"], [data-slot="select-content"], [data-slot="combobox-content"], [data-slot="context-menu-content"])).shadow-md':
      { "@apply shadow-(--shadow8)": {} },
    ':where(.fluent :is([data-slot="card"], [data-slot="dialog-content"], [data-slot="alert-dialog-content"]))[class~="ring-foreground/10"]':
      { "@apply ring-transparent": {} },
    ':where(.fluent :is([data-slot="dialog-overlay"], [data-slot="alert-dialog-overlay"], [data-slot="drawer-overlay"], [data-slot="sheet-overlay"]))[class~="bg-black/10"]':
      { "background-color": "var(--colorBackgroundOverlay)", "backdrop-filter": "none" },
    ':where(.fluent [data-slot="alert-title"]).font-medium': { "font-weight": "var(--fontWeightSemibold)" },
    ':where(.fluent [data-slot="alert"])[class~="px-2.5"]': {
      "padding-inline-start": "var(--spacingHorizontalM)",
    },
    [`${activePage}.overflow-hidden`]: {
      overflow: "visible", "clip-path": "inset(-2px -2px -2px -6px)",
    },
    [`${activePage}.overflow-hidden:is([dir="rtl"], [dir="rtl"] *)`]: {
      "clip-path": "inset(-2px -6px -2px -2px)",
    },
    ...appearanceUtilities,
    ...controlUtilities,
    ...surfaceUtilities,
    ...actionUtilities,
    [`${frame}[class~="dark:aria-invalid:border-destructive/50"]:is(.dark *)[aria-invalid="true"]:not(:focus-within)`]: {
      "border-color": "var(--nova-field-stroke)",
      "border-bottom-color": "var(--nova-field-stroke-bottom)",
    },
  },
  "@media (forced-colors: none)": {
    ".fluent": { "color-scheme": "light" },
    ".fluent.dark": { "color-scheme": "dark" },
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
    [slots(fields + " switch switch-thumb progress-indicator")]: { transition: "none" },
    '.fluent [data-slot="switch"]::before': { transition: "none" },
    ...controlMotion,
    [slots("skeleton")]: { animation: "none" },
    [button]: { "transition-duration": "0s" },
  },
  "@media (forced-colors: active)": {
    ...controlForced,
    ...actionForcedColors,
    [mixed]: { "forced-color-adjust": "none", color: "ButtonText" },
    '.fluent [data-slot="checkbox"][aria-disabled="true"] > [data-slot="checkbox-indicator"]': { color: "GrayText" },
    [thumb]: { "forced-color-adjust": "none", "background-color": "CanvasText" },
    [`${thumb}[data-checked]`]: { "background-color": "Canvas" },
    '.fluent [data-slot="switch"][data-disabled] > [data-slot="switch-thumb"]': { "background-color": "GrayText" },
    '.fluent :is([data-slot="radio-group-indicator"] > span, [data-slot="questionnaire-choice-indicator-dot"], [data-slot="switch"][data-checked], [data-slot="tabs-trigger"][data-active], [aria-pressed="true"], [data-slot="slider-range"], [data-slot="progress-indicator"])': {
      "forced-color-adjust": "none", "background-color": "Highlight", color: "HighlightText",
    },
    [slots("separator skeleton dropdown-menu-separator context-menu-separator")]: {
      "forced-color-adjust": "none", "background-color": "CanvasText",
    },
    '.fluent [data-slot="marker"][data-variant="separator"]::before': { "forced-color-adjust": "none", "background-color": "CanvasText" },
    [slots("dropdown-menu-content context-menu-content popover-content select-content combobox-content dialog-content alert-dialog-content tooltip-content hover-card-content")]: {
      border: "1px solid CanvasText",
    },
    '.fluent :focus-visible, .fluent [data-slot="slider-thumb"]:focus-within, .fluent [data-slot="input-otp-slot"][data-active="true"]': { outline: "2px solid Highlight" },
    [field]: { "background-image": "none", "border-color": "ButtonText" },
    [`${field}:focus-within`]: { outline: "2px solid Highlight", "outline-offset": "2px" },
    '.fluent [data-slot="table-row"]:is([data-state="selected"], [aria-selected="true"])': {
      outline: "1px solid Highlight",
      "outline-offset": "-1px",
    },
  },
};
