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

function slots(names: string, scope = ".fluent") {
  return (
    scope + " :is(" +
    names
      .split(" ")
      .map((name) => `[data-slot="${name}"]`)
      .join(", ") +
    ")"
  );
}

const fields = "input textarea input-group select-trigger native-select combobox-chips questionnaire-input input-otp-slot";
const field = slots(fields);
const frame = `:where(${field})`;
const menu = slots("dropdown-menu-item context-menu-item command-item select-item combobox-item");
const buttonClass = String.raw`.group\/button`;
const button = `:where(.fluent) ${buttonClass}`;
const tabs = '.fluent [data-slot="tabs-list"][data-variant="line"] > [data-slot="tabs-trigger"]';
const calendar = '.fluent [data-slot="calendar"]';
const today = `${calendar} [data-today="true"]:not([data-outside]) > button:enabled`;

const dialogs = slots("dialog-content alert-dialog-content");
const footers = slots("card-footer dialog-footer alert-dialog-footer");
const labels = slots("label field-label");
const captions = slots("field-description field-error", "&.fluent");
const activePage = slots("sidebar-menu-button sidebar-menu-sub-button") + ':is([data-active]:not([data-active="false"]), [aria-current="page"])';

const actions = slots("dialog-footer alert-dialog-footer alert-action");
const alert = '.fluent [data-slot="alert"].grid:has(> [data-slot="alert-action"].absolute)';
const mixed = '.fluent [data-slot="checkbox"][aria-checked="mixed"] > [data-slot="checkbox-indicator"]';
const selectionCell = slots("table-head table-cell") + ':has(> [data-slot="checkbox"]:only-child)';
const thumb = '.fluent [data-slot="switch-thumb"]';
const indicator = '.fluent [data-slot="progress-indicator"]';

// Nova reduces the physical inset on the add-on side. Mirror only that
// inset, leaving the opposite edge available for the consumer.
const start = ':where(.fluent [data-slot="input-group"]):has(> [data-align="inline-start"]):where(:not(:has(> [data-align="inline-end"]))) > input[class~="px-2.5"]';
const end = ':where(.fluent [data-slot="input-group"]):has(> [data-align="inline-end"]):where(:not(:has(> [data-align="inline-start"]))) > input[class~="px-2.5"]';

export const css = {
  // Anchor the default to the layout, not the spacing candidate. Otherwise
  // md:gap-2 and md:p-4 would repeat the Fluent adjustment at that breakpoint.
  "@utility flex": {
    '&:where(.fluent [data-slot="field"].flex.gap-2)': { "row-gap": "var(--spacingVerticalXXS)" },
  },
  "@utility px-*": {
    "--tw-sort": "padding-block",
    [`&:where(${start}, ${end})`]: { "--tw-sort": '--value("2.5")', "padding-inline": "revert-layer" },
  },
  "@utility grid": {
    "--tw-sort": "padding-inline",
    '&:where(.fluent [data-slot="alert-dialog-content"].grid.p-4)': { padding: "var(--spacingHorizontalXXL)" },
    ':where(.fluent &.grid[data-slot="alert-dialog-content"] [data-slot="alert-dialog-footer"]).p-4': { padding: "0" },
  },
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
    ':where(&.fluent [data-slot="table-head"]).h-10': { height: "32px" },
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
  "@layer components": {
    [start]: { "padding-inline": "--spacing(1.5) --spacing(2.5)" },
    [end]: { "padding-inline": "--spacing(2.5) --spacing(1.5)" },
    '.fluent[dir="rtl"], .fluent [dir="rtl"]': { "--nova-arrow": "-1 1" },
    '.fluent[dir="ltr"], .fluent [dir="ltr"]': { "--nova-arrow": "none" },
    '.fluent [data-slot="breadcrumb-separator"] > svg': { scale: "var(--nova-arrow, none)" },
    '.fluent [data-slot="input-group-addon"][data-align="inline-start"].pl-2': {
      "padding-inline-start": "--spacing(2)", "margin-inline-start": "var(--nova-addon-offset, 0)",
    },
    '.fluent [data-slot="input-group-addon"][data-align="inline-end"].pr-2': {
      "padding-inline-end": "--spacing(2)", "margin-inline-end": "var(--nova-addon-offset, 0)",
    },
    '.fluent[data-apvee-section][data-base-ui-portal]': {
      color: "var(--foreground)",
      "font-family": "var(--fontFamilyBase)",
      "font-size": "var(--text-sm)",
      "line-height": "var(--text-sm--line-height)",
    },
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
    [slots("attachment-description bubble-content questionnaire-error trace-line code-block-line")]: {
      "--destructive": "var(--colorStatusDangerForeground2)",
    },
    [`${button}.text-primary.underline-offset-4, .fluent [data-slot="badge"].text-primary.underline-offset-4`]: { "--primary": "var(--colorBrandForegroundLink)" },
    [`${button}.text-destructive, .fluent [data-slot="badge"].text-destructive`]: {
      "--destructive": "var(--colorStatusDangerForeground2)",
    },
    [activePage]: { position: "relative", "--sidebar-accent": "var(--colorNeutralBackground2Selected)" },
    [`${activePage}::before`]: {
      content: '""', position: "absolute", "inset-inline-start": "0", "inset-block": "0", "margin-block": "auto",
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
    '.fluent [data-slot="switch"]::before': { content: '""', transition: "flex-grow var(--duration-normal) var(--ease-out)" },
    '.fluent [data-slot="switch"][data-checked]::before': { "flex-grow": "1" },
    '.fluent [data-slot="scroll-area-thumb"]': { "--border": "var(--input)" },
    '.fluent [data-slot="slider-range"]': { "--primary": "var(--colorCompoundBrandBackground)" },
    '.fluent [data-slot="trace-title"].truncate:has(> .sr-only)': { position: "relative" },
    [indicator]: { "--primary": "var(--colorCompoundBrandBackground)" },
    [`${indicator}[data-indeterminate]`]: { width: "33%", animation: "var(--animate-pulse, pulse 2s infinite)" },
    [mixed]: { width: "8px", height: "8px", "background-color": "currentColor" },
    [`${mixed} > svg`]: { display: "none" },
    '.fluent [data-slot="alert"]': {
      "--card": "var(--muted)",
      "--card-foreground": "var(--foreground)",
      "padding-inline-start": "var(--spacingHorizontalM)",
    },
    '.fluent [data-slot="alert"].text-destructive': {
      "--card": "var(--colorStatusDangerBackground1)",
      "--destructive": "var(--foreground)",
      "border-color": "var(--colorStatusDangerBorder1)",
    },
    '.fluent [data-slot="table"]': {
      "--nova-table-height": "44px",
      "--nova-table-stroke": "var(--stroke-thin)",
      color: "var(--foreground)",
      "font-size": "var(--text-sm)",
      "line-height": "var(--text-sm--line-height)",
    },
    [selectionCell]: { width: "--spacing(11)" },
    [`${selectionCell} > [data-slot="checkbox"]`]: { "margin-inline": "auto" },
    '.fluent [data-slot="table-cell"]': { height: "calc(var(--nova-table-height) + var(--nova-table-stroke))" },
    '.fluent [data-slot="table-header"] > [data-slot="table-row"]': { "--muted": "transparent" },
    '.fluent [data-slot="table-row"]': { "border-color": "var(--colorNeutralStroke2)" },
    '.fluent [data-slot="table-row"][data-state="selected"]': {
      "--muted": "var(--colorBrandBackground2)",
      "border-color": "var(--colorTransparentStrokeInteractive)",
    },
    [`${tabs}::after`]: { "--foreground": "var(--ring)" },
    [`${tabs}:hover::after`]: { "--foreground": "var(--colorCompoundBrandStrokeHover)" },
    [`${tabs}:active::after`]: { "--foreground": "var(--colorCompoundBrandStrokePressed)" },
    '.fluent [data-slot="menubar-trigger"]:focus-visible': {
      "background-color": "var(--muted)", "@apply ring-2 ring-ring": {},
    },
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
    ...Object.fromEntries(["left", "right"].flatMap((side, index) =>
      [["button", "0.3"], ["kbd", "0.15"]].map(([tag, offset]) => [
        `:where(.fluent [data-slot="input-group-addon"][data-align="inline-${index ? "end" : "start"}"]).p${side[0]}-2[class~="has-[>${tag}]:m${side[0]}-[-${offset}rem]"]:has(> ${tag})`,
        { [`margin-${side}`]: "revert-layer", "--nova-addon-offset": `-${offset}rem` },
      ]))),
    ':where(.fluent [data-slot="trace-line"])[class~="data-[status=pending]:opacity-60"][data-status="pending"]': { opacity: "1" },
    ':where(.fluent [data-slot="trace-description"])[class~="text-muted-foreground/70"]': { color: "var(--muted-foreground)" },
    ':where(.fluent [data-slot="tabs-trigger"])[class~="text-foreground/60"]:where(:not([data-active], :hover))': { color: "var(--muted-foreground)" },
    ':where(.fluent [data-slot="code-block-line"])[class~="bg-destructive/10"]': {
      "background-color": "var(--colorStatusDangerBackground1)",
    },
    [start]: { "padding-left": "revert-layer" },
    [end]: { "padding-right": "revert-layer" },
    ':where(.fluent [data-slot="dialog-close"].absolute).right-2': { right: "auto", "inset-inline-end": "--spacing(2)" },
    ':where(.fluent [data-slot="sheet-close"].absolute).right-3': { right: "auto", "inset-inline-end": "--spacing(3)" },
    [alert]: { "grid-template-columns": "minmax(0, 1fr) fit-content(50%)", "overflow-wrap": "anywhere" },
    [`${alert}:has(> svg)`]: { "grid-template-columns": "auto minmax(0, 1fr) fit-content(50%)" },
    [`${alert}[class~="has-data-[slot=alert-action]:pr-18"]`]: { "padding-right": "0.625rem" },
    [`${alert} > [data-slot="alert-action"].absolute`]: { position: "static", "grid-column": "-2", "grid-row": "1 / span 2", "min-width": "0" },
    [`:where(${actions} > :is(button, [data-slot="badge"])).whitespace-nowrap`]: { "white-space": "normal" },
    ':where(.fluent [data-slot="field-description"])[class~="nth-last-2:-mt-1"]:nth-last-child(2)': { "margin-block-start": "0" },
    '.fluent [data-slot="switch"] > [data-slot="switch-thumb"]:is([data-checked], [data-unchecked])': {
      width: "auto", "max-height": "100%", "aspect-ratio": "1", translate: "none",
    },
    [`:where(${footers}).border-t`]: { "border-top-width": "0" },
    [`:where(${footers})[class~="bg-muted/50"]`]: { "background-color": "transparent" },
    ':where(.fluent [data-slot="alert-dialog-title"]).text-base': {
      "font-size": "var(--text-lg)", "line-height": "var(--text-lg--line-height)",
    },
    ':where(.fluent [data-slot="alert-dialog-title"]).font-medium': { "font-weight": "var(--font-weight-semibold)" },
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
      { "@apply ring-0": {}, "border-color": "var(--nova-field-stroke)" },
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
    [`${button}.border-border[class~="hover:bg-muted"]:hover`]: {
      "background-color": "var(--colorTransparentBackgroundHover)",
      "border-color": "var(--colorNeutralStroke1Hover)",
    },
    [`${button}:is(.bg-primary, .bg-secondary)[class~="disabled:opacity-50"]:disabled`]: { opacity: "1" },
    ':where(.fluent :is([data-slot="popover-content"], [data-slot="dropdown-menu-content"], [data-slot="select-content"], [data-slot="combobox-content"], [data-slot="context-menu-content"])).shadow-md':
      { "@apply shadow-(--shadow8)": {} },
    ':where(.fluent :is([data-slot="card"], [data-slot="dialog-content"], [data-slot="alert-dialog-content"]))[class~="ring-foreground/10"]':
      { "@apply ring-transparent": {} },
    ':where(.fluent :is([data-slot="dialog-overlay"], [data-slot="alert-dialog-overlay"]))[class~="bg-black/10"]':
      { "background-color": "var(--colorBackgroundOverlay)", "backdrop-filter": "none" },
    ':where(.fluent [data-slot="alert-title"]).font-medium': { "font-weight": "var(--fontWeightSemibold)" },
    ':where(.fluent [data-slot="alert"])[class~="px-2.5"]': {
      "padding-inline-start": "var(--spacingHorizontalM)",
    },
    ':where(.fluent [data-slot="table-body"] > [data-slot="table-row"])[class~="hover:bg-muted/50"]:hover': {
      "background-color": "var(--accent)",
    },
    '.fluent [data-slot="table-body"] > tr.border-b:last-child': {
      "border-bottom-width": "var(--nova-table-stroke)",
    },
    [`${frame}[class~="dark:aria-invalid:border-destructive/50"]:is(.dark *)[aria-invalid="true"]`]: {
      "border-color": "var(--colorPaletteRedBorder2)",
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
    [slots("skeleton progress-indicator")]: { animation: "none" },
    [button]: { "transition-duration": "0s" },
  },
  "@media (forced-colors: active)": {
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
    '.fluent :focus-visible, .fluent [data-slot="slider-thumb"]:focus-within': { outline: "2px solid Highlight" },
    [field]: { "background-image": "none", "border-color": "ButtonText" },
    [`${field}:focus-within`]: { outline: "2px solid Highlight", "outline-offset": "2px" },
    '.fluent [data-slot="table-row"][data-state="selected"]': {
      outline: "1px solid Highlight",
      "outline-offset": "-1px",
    },
  },
};
