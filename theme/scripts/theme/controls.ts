const slider = '.fluent [data-slot="slider"]';
const dot = `${slider} [data-slot="slider-thumb"]`;
const toggle = '.fluent [data-slot="switch"]';
const indicatorControl = '.fluent :is([data-slot="checkbox"], [data-slot="radio-group-item"])';
const selectionControl = '.fluent :is([data-slot="checkbox"], [data-slot="radio-group-item"], [data-slot="switch"])';
const unavailable = ':is(:disabled, [aria-disabled="true"], [data-disabled])';
const choice = '.fluent [data-slot="questionnaire-choice"]';
const track = '.fluent [data-slot="progress-track"]';
const indicator = '.fluent [data-slot="progress-indicator"]';
const pending = `${indicator}[data-indeterminate]`;
const spinner = '.fluent :is([data-slot="spinner"], :where([data-slot="toast"][data-type="loading"] [data-slot="toast-icon"]) > svg)';

export const controlComponents = {
  '.fluent [data-slot="skeleton"]': { "--muted": "var(--colorNeutralStencil1)" },
  '.fluent [data-slot="scroll-area-thumb"]': { "--border": "var(--colorScrollbarOverlay)" },

  [slider]: { "--primary": "var(--colorCompoundBrandBackground)" },
  [`${slider}:hover`]: { "--primary": "var(--colorCompoundBrandBackgroundHover)" },
  [`${slider}:active`]: { "--primary": "var(--colorCompoundBrandBackgroundPressed)" },
  [`${slider}[data-disabled]`]: {
    "--primary": "var(--colorNeutralForegroundDisabled)",
    "--muted": "var(--colorNeutralBackgroundDisabled)",
    "--border": "var(--colorNeutralForegroundDisabled)",
  },
  [`${dot}:has(> input:focus-visible)`]: {
    outline: "2px solid var(--colorStrokeFocus2)", "outline-offset": "6px",
  },

  // The field reports validation. The indicator keeps its selection and pointer state.
  ...Object.fromEntries([["", ""], [":hover", "Hover"], [":active", "Pressed"]].map(([selector, state]) => [
    indicatorControl + selector,
    {
      "--nova-choice-stroke": `var(--colorNeutralStrokeAccessible${state})`,
      "--nova-choice-selected": `var(--colorCompoundBrandStroke${state})`,
      "--nova-choice-mark": `var(--colorCompoundBrandForeground1${state})`,
      "--primary": `var(--colorCompoundBrandBackground${state})`,
    },
  ])),
  [`${indicatorControl}${unavailable}`]: {
    "--nova-choice-stroke": "var(--colorNeutralStrokeDisabled)",
    "--nova-choice-selected": "var(--colorNeutralStrokeDisabled)",
    "--nova-choice-mark": "var(--colorNeutralForegroundDisabled)",
    "--primary": "transparent",
    "--primary-foreground": "var(--colorNeutralForegroundDisabled)",
  },

  // A flexible spacer moves the thumb in the inline direction, including RTL.
  [`${toggle}::before`]: { content: '""', transition: "flex-grow var(--duration-normal) var(--ease-in-out)" },
  [`${toggle}[data-checked]::before`]: { "flex-grow": "1" },
  [toggle]: {
    "--nova-switch-stroke": "var(--colorNeutralStrokeAccessible)",
    "--primary": "var(--colorCompoundBrandBackground)",
  },
  [`${toggle}:hover`]: {
    "--nova-switch-stroke": "var(--colorNeutralStrokeAccessibleHover)",
    "--primary": "var(--colorCompoundBrandBackgroundHover)",
  },
  [`${toggle}:active`]: {
    "--nova-switch-stroke": "var(--colorNeutralStrokeAccessiblePressed)",
    "--primary": "var(--colorCompoundBrandBackgroundPressed)",
  },
  [`${toggle}[data-disabled]`]: {
    "--nova-switch-stroke": "var(--colorNeutralStrokeDisabled)",
    "--primary": "var(--colorNeutralBackgroundDisabled)",
  },

  [track]: { "--muted": "var(--colorNeutralBackground6)" },
  [indicator]: { "--primary": "var(--colorCompoundBrandBackground)", "border-radius": "inherit" },
  [pending]: {
    position: "relative",
    width: "33%",
    "background-image": "linear-gradient(to right, var(--colorNeutralBackground6), transparent, var(--colorNeutralBackground6))",
    animation: "fluent-progress-slide 3s linear infinite",
  },

  [spinner]: {
    "--nova-spinner-track": "var(--colorBrandStroke2Contrast)",
    color: "var(--colorBrandStroke1)",
    // Loader2 has a radius of 9 and a 2-unit stroke in a 24-unit viewBox.
    stroke: "currentColor",
    "background-image": "radial-gradient(closest-side, transparent 65%, var(--nova-spinner-track) 67% 82%, transparent 84%)",
  },
  '.fluent :is([data-slot="button"], [data-slot="badge"]).bg-primary > [data-slot="spinner"]': {
    "--nova-spinner-track": "var(--colorNeutralStrokeAlpha2)",
    color: "var(--colorNeutralStrokeOnBrand2)",
  },
};

export const controlUtilities = {
  [`${selectionControl}[class~="aria-invalid:ring-3"][aria-invalid="true"]`]: { "@apply ring-0": {} },
  [`${selectionControl}[class~="focus-visible:ring-3"]:focus-visible`]: {
    "@apply ring-0": {},
    outline: "2px solid var(--colorStrokeFocus2)", "outline-offset": "2px",
  },
  [`${indicatorControl}.border-input:not([data-checked], [aria-checked="mixed"])`]: {
    "border-color": "var(--nova-choice-stroke)",
  },
  [`${indicatorControl}.border-input:is([data-checked], [aria-checked="mixed"])`]: {
    "border-color": "var(--nova-choice-selected)",
  },
  [`${indicatorControl}[class~="dark:bg-input/30"]:not([data-checked])`]: { "background-color": "transparent" },
  [`${indicatorControl}${unavailable}[class~="disabled:opacity-50"]`]: { opacity: "1" },
  '.fluent [data-slot="radio-group-item"][data-checked][class~="data-checked:bg-primary"]': {
    "background-color": "transparent", "--primary-foreground": "var(--nova-choice-mark)",
  },
  '.fluent [data-slot="checkbox"][aria-checked="mixed"]': { color: "var(--nova-choice-mark)" },
  // The stock 12px thumb forms the center of Fluent's 20px concentric circles.
  [`${dot}.bg-white`]: {
    "background-color": "var(--primary)",
    "border-color": "transparent",
    "box-shadow": "0 0 0 3px var(--background), 0 0 0 4px var(--border)",
  },
  [`${slider} > [data-disabled][class~="data-disabled:opacity-50"]`]: { opacity: "1" },
  [`${toggle}[data-unchecked][class~="data-unchecked:bg-input"]`]: {
    "background-color": "transparent",
  },
  [`${toggle}[data-unchecked].border-transparent`]: {
    "border-color": "var(--nova-switch-stroke)",
  },
  [`${toggle}[data-checked].border-transparent`]: { "border-color": "transparent" },
  [`${toggle}[data-disabled][class~="data-disabled:opacity-50"]`]: { opacity: "1" },
  [`${toggle} > [data-slot="switch-thumb"]:is([data-checked], [data-unchecked])`]: {
    width: "auto", "max-height": "100%", "aspect-ratio": "1", translate: "none",
    border: "2px solid transparent", "background-clip": "padding-box",
    "background-color": "var(--nova-switch-stroke)",
  },
  [`${toggle}[data-checked] > [data-slot="switch-thumb"][data-checked]`]: {
    "background-color": "var(--colorNeutralForegroundInverted)",
  },
  [`${toggle}[data-disabled] > [data-slot="switch-thumb"]:is([data-checked], [data-unchecked])`]: {
    "background-color": "var(--colorNeutralForegroundDisabled)",
  },
  [`${choice}.border-input`]: { "border-color": "var(--border)" },
  [`${choice}.border-input:where(:hover)`]: { "border-color": "var(--colorNeutralStroke1Hover)" },
  [`${choice}.border-input:where(:has(> input:focus-visible))`]: { "border-color": "var(--colorNeutralStroke1Pressed)" },
  [`${choice}.border-input:where([data-invalid]:not([data-invalid="false"]), :has(> input[aria-invalid="true"]))`]: {
    "border-color": "var(--colorPaletteRedBorder2)",
  },
  [`${choice}.border-input:where([data-disabled]:not([data-disabled="false"]), :has(> input:disabled))`]: {
    "border-color": "var(--colorNeutralStrokeDisabled)",
  },
  [spinner]: {
    animation: "fluent-spinner-turn 1.5s linear infinite",
  },
  [`${spinner} > path`]: {
    animation: "fluent-spinner-arc 1.5s var(--curveEasyEase) infinite",
  },
};

export const controlAnimations = {
  "@keyframes fluent-progress-slide": { from: { "inset-inline-start": "-33%" }, to: { "inset-inline-start": "100%" } },
  "@keyframes fluent-progress-pulse": { "0%, 100%": { opacity: "0.2" }, "50%": { opacity: "1" } },
  "@keyframes fluent-spinner-turn": { to: { transform: "rotate(360deg)" } },
  "@keyframes fluent-spinner-arc": {
    from: { "stroke-dasharray": "5 56", "stroke-dashoffset": "0" },
    "50%": { "stroke-dasharray": "39 56", "stroke-dashoffset": "-2" },
    to: { "stroke-dasharray": "5 56", "stroke-dashoffset": "-39" },
  },
};

export const controlMotion = {
  [pending]: { width: "100%", animation: "fluent-progress-pulse 3s linear infinite" },
  [spinner]: { animation: "fluent-spinner-turn 1.8s linear infinite" },
  [`${spinner} > path`]: { animation: "none" },
};

export const controlForced = {
  '.fluent [data-slot="scroll-area-thumb"]': { "forced-color-adjust": "none", "background-color": "CanvasText" },
  '.fluent [data-slot="slider-track"]': { "forced-color-adjust": "none", "background-color": "GrayText" },
  [dot]: { "forced-color-adjust": "none", "background-color": "Highlight", "box-shadow": "0 0 0 3px Canvas, 0 0 0 4px CanvasText" },
  [track]: { "forced-color-adjust": "none", "background-color": "GrayText" },
  [pending]: { "background-image": "none" },
  [spinner]: { "forced-color-adjust": "none", "--nova-spinner-track": "HighlightText", color: "Highlight" },
};
