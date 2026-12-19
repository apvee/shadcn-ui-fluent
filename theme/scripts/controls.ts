const slider = '.fluent [data-slot="slider"]';
const dot = `${slider} [data-slot="slider-thumb"]`;
const toggle = '.fluent [data-slot="switch"]';
const choice = '.fluent [data-slot="questionnaire-choice"]';
const track = '.fluent [data-slot="progress-track"]';
const indicator = '.fluent [data-slot="progress-indicator"]';
const pending = `${indicator}[data-indeterminate]`;
const spinner = '.fluent :is([data-slot="spinner"], :where([data-slot="toast"][data-type="loading"] [data-slot="toast-icon"]) > svg)';

export const controlComponents = {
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
  [`${toggle}[data-unchecked].border-transparent:where(:not([aria-invalid="true"]))`]: {
    "border-color": "var(--nova-switch-stroke)",
  },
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
