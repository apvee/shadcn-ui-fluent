const disabled = ':disabled, [aria-disabled="true"], [data-disabled]:not([data-disabled="false"])';
const inactive = `${disabled}, [hidden], [inert], [readonly], [aria-readonly="true"], [data-readonly]:not([data-readonly="false"])`;
const clickable = `:not(${inactive}, :is(${inactive}) *, [draggable="true"], [contenteditable]:not([contenteditable="false"]))`;
const choice = 'input[type="checkbox"], input[type="radio"], [role="checkbox"], [role="radio"], [role="switch"]';
const roles = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"]';
const options = '[data-slot="select-item"], [data-slot="combobox-item"], [data-slot="command-item"]';
const menuSlots = ':where([data-slot^="dropdown-menu-"], [data-slot^="context-menu-"], [data-slot^="menubar-"]):is([data-slot$="-item"], [data-slot$="-sub-trigger"])';
const items = `${menuSlots}, ${options}`;
const menu = `.fluent :is(${items})`;
const selected = '[aria-selected="true"], [aria-checked="true"], [data-selected]:not([data-selected="false"]), [data-checked]:not([data-checked="false"])';
const highlighted = ':hover, :focus, [data-highlighted], [data-popup-open], [data-open], [data-slot="command-item"][data-selected="true"]';

const toggle = '[data-slot="toggle"], [data-slot="toggle-group-item"]';
const arrow = ':is([data-slot="carousel-previous"], [data-slot="carousel-next"]).border-border';
const action = `.fluent :is(${toggle}, ${arrow})`;
const line = '.fluent [data-slot="tabs-list"][data-variant="line"] > [data-slot="tabs-trigger"]';
const button = String.raw`.fluent .group\/button`;
const enabled = `:where(:not(${disabled}))`;
const breadcrumb = '.fluent [data-slot="breadcrumb-link"]';
const navigation = '[data-slot="menubar-trigger"], [data-slot="navigation-menu-trigger"], [data-slot="navigation-menu-link"], [data-slot="pagination-link"]';
// Calendar arrows use buttonVariants directly. Day buttons have their own range and selection states.
const ghost = String.raw`.group\/button[class~="aria-expanded:bg-muted"]:not(.border-border, [data-day])`;
const subtle = `.fluent :is(${navigation}, :where(${ghost}))[class~="hover:bg-muted"]`;
const current = ':is([aria-current="page"], [aria-expanded="true"], [aria-pressed="true"], [data-active]:where(:not([data-active="false"])), [data-popup-open], [data-open])';
const scroller = '[data-slot="message-scroller-button"][data-variant="secondary"]';
const secondary = `${button}:is(.bg-secondary[class*="hover:bg-[color-mix("], ${scroller}[class~="hover:bg-muted"])`;
const outline = `${button}.border-border[class~="hover:bg-muted"]:where(:not(${scroller}, [data-slot="pagination-link"], ${arrow}))`;
const link = `${button}.text-primary.underline-offset-4`;
const destructive = `${button}.text-destructive[class~="hover:bg-destructive/20"]`;

function buttonState(state: "Hover" | "Pressed" | "Selected", kind: "Subtle" | "Secondary" | "Outline") {
  const fill = kind === "Subtle" ? "SubtleBackground" : kind === "Outline" ? "TransparentBackground" : "NeutralBackground1";
  return {
    "background-color": `var(--color${fill}${state})`,
    color: `var(--colorNeutralForeground${kind === "Subtle" ? 2 : 1}${state})`,
    ...(kind === "Subtle" ? {} : { "border-color": `var(--colorNeutralStroke1${state})` }),
  };
}

export const actionComponents = {
  [breadcrumb]: { color: "var(--colorNeutralForeground2)" },
  [`${breadcrumb}${enabled}:hover`]: buttonState("Hover", "Subtle"),
  [`${breadcrumb}${enabled}:active`]: buttonState("Pressed", "Subtle"),
  [`${breadcrumb}:focus-visible`]: { outline: "2px solid var(--colorStrokeFocus2)", "outline-offset": "2px" },
  // Native input cursors override inheritance. Keep editable comboboxes and drag targets alone.
  [`.fluent :is(button, summary, select, a[href], input:is([type="button"], [type="submit"], [type="reset"], [type="file"], [type="range"], [type="color"]), ${choice}, [role="button"], [role="tab"], [role="link"], [role="slider"], [role="combobox"]:not(input, textarea), [data-slot="slider"], ${roles}, ${items})${clickable}`]: {
    cursor: "pointer",
  },
  [`.fluent label${clickable}:is(:has(:is(${choice})), :is(${choice}):not(${inactive}) + label[for], [data-slot="field"]:has(:is(button, select, ${choice}):not(${inactive})) label[for]):not(:has(:is(${inactive})))`]: {
    cursor: "pointer",
  },
  [`.fluent a[href]:is(${inactive}, :is(${inactive}) *)`]: { cursor: "default" },
  [`.fluent input[type="file"]${clickable}::file-selector-button`]: { cursor: "pointer" },

  [menu]: {
    "--accent": "var(--colorNeutralBackground1Hover)",
    "--accent-foreground": "var(--colorNeutralForeground2Hover)",
    "--nova-item-pressed": "var(--colorNeutralBackground1Pressed)",
    "--nova-item-pressed-foreground": "var(--colorNeutralForeground2Pressed)",
    color: "var(--colorNeutralForeground2)",
  },
  [`.fluent :is(${options})`]: {
    "--accent-foreground": "var(--colorNeutralForeground1Hover)",
    "--nova-item-pressed-foreground": "var(--colorNeutralForeground1Pressed)",
    color: "var(--colorNeutralForeground1)",
  },
  // cmdk can serialize false. Nova's presence-based data-selected utility still matches.
  '.fluent [data-slot="command-item"]': { "--muted": "transparent" },
  [`${menu}[data-variant="destructive"]`]: {
    "--destructive": "var(--colorStatusDangerForeground2)",
    "--accent": "var(--colorStatusDangerBackground1)",
    "--accent-foreground": "var(--colorStatusDangerForeground1)",
    "--nova-item-pressed": "var(--colorStatusDangerBackground2)",
    "--nova-item-pressed-foreground": "var(--colorStatusDangerForeground2)",
  },
  [`${menu}:where(:is(${selected}):not(${disabled}))`]: {
    "--muted": "var(--colorNeutralBackground1Selected)",
    "background-color": "var(--colorNeutralBackground1Selected)",
  },
  [`${menu}:is(${highlighted}):where(:not(${disabled}))`]: {
    "background-color": "var(--accent)", color: "var(--accent-foreground)",
    "--muted": "var(--accent)", "--foreground": "var(--accent-foreground)", "--destructive": "var(--accent-foreground)",
  },
  [`${menu}:active:where(:not(${disabled}))`]: {
    "--accent": "var(--nova-item-pressed)", "--accent-foreground": "var(--nova-item-pressed-foreground)",
    "background-color": "var(--accent)", color: "var(--accent-foreground)",
  },
  [`${menu}:is(${disabled})`]: {
    "--accent": "transparent", "--accent-foreground": "var(--colorNeutralForegroundDisabled)",
    "--foreground": "var(--colorNeutralForegroundDisabled)", "--destructive": "var(--colorNeutralForegroundDisabled)",
    "--muted-foreground": "var(--colorNeutralForegroundDisabled)", color: "var(--colorNeutralForegroundDisabled)",
  },
  '.fluent [data-slot="menubar-trigger"]:focus-visible': {
    "background-color": "var(--muted)", "@apply ring-2 ring-ring": {},
  },
  [action]: {
    "--muted": "var(--colorSubtleBackgroundSelected)",
    "--foreground": "var(--colorNeutralForeground2)",
    color: "var(--foreground)",
  },
  [`${action}:is([aria-pressed="true"], [data-state="on"])`]: {
    "--foreground": "var(--colorNeutralForeground2Selected)",
  },
  [`${action}:hover`]: {
    "--muted": "var(--colorSubtleBackgroundHover)", "--foreground": "var(--colorNeutralForeground2Hover)",
  },
  [`${action}:active`]: {
    "--muted": "var(--colorSubtleBackgroundPressed)", "--foreground": "var(--colorNeutralForeground2Pressed)",
  },
  [`${action}.border-input`]: {
    "--muted": "var(--colorNeutralBackground1Selected)", "--input": "var(--colorNeutralStroke1)",
    "--foreground": "var(--colorNeutralForeground1)",
  },
  [`${action}.border-input:is([aria-pressed="true"], [data-state="on"])`]: {
    "--foreground": "var(--colorNeutralForeground1Selected)",
  },
  [`${action}.border-input:hover`]: {
    "--muted": "var(--colorNeutralBackground1Hover)", "--foreground": "var(--colorNeutralForeground1Hover)",
    "--input": "var(--colorNeutralStroke1Hover)",
  },
  [`${action}.border-input:active`]: {
    "--muted": "var(--colorNeutralBackground1Pressed)", "--foreground": "var(--colorNeutralForeground1Pressed)",
    "--input": "var(--colorNeutralStroke1Pressed)",
  },
  [`${action}:is(${disabled})`]: {
    "--muted": "transparent", "--foreground": "var(--colorNeutralForegroundDisabled)",
  },
  [`${action}.border-input:is(${disabled})`]: {
    "--muted": "var(--colorNeutralBackgroundDisabled)", "--foreground": "var(--colorNeutralForegroundDisabled)",
    "--input": "var(--colorNeutralStrokeDisabled)", "--background": "var(--colorNeutralBackgroundDisabled)",
  },
  [`${line}::after`]: { "--foreground": "var(--ring)", "border-radius": "var(--borderRadiusCircular)" },
  [`${line}[data-active]:hover::after`]: { "--foreground": "var(--colorCompoundBrandStrokeHover)" },
  [`${line}[data-active]:active::after`]: { "--foreground": "var(--colorCompoundBrandStrokePressed)" },
  [`${line}[data-active]:is(${disabled})::after`]: { "--foreground": "var(--colorNeutralForegroundDisabled)" },
};

export const actionUtilities = {
  // Keep the focus stroke independent of selection, brand and validation colors.
  [`${button}[class~="aria-invalid:ring-3"][class~="aria-invalid:ring-destructive/20"][aria-invalid="true"]:not(:focus-visible)`]: {
    "@apply ring-0": {},
  },
  [`${button}[class~="focus-visible:ring-3"][class~="focus-visible:ring-ring/50"]:focus-visible`]: {
    "--ring": "var(--colorStrokeFocus2)",
  },
  [`${button}.bg-primary[class~="focus-visible:ring-3"][class~="focus-visible:ring-ring/50"]:focus-visible`]: {
    "outline": "1px solid var(--colorNeutralForegroundOnBrand)", "outline-offset": "-2px",
  },
  [`.fluent :is(${toggle}, [data-slot="tabs-trigger"], [data-slot="accordion-trigger"]):is([class~="focus-visible:ring-[3px]"], [class~="focus-visible:ring-3"])[class~="focus-visible:ring-ring/50"]:focus-visible`]: {
    "@apply ring-0": {},
    outline: "2px solid var(--colorStrokeFocus2)", "outline-offset": "-2px",
    "border-color": "transparent",
  },
  [`.fluent [data-slot="accordion-trigger"]:is(${disabled})[class~="aria-disabled:opacity-50"]`]: {
    color: "var(--colorNeutralForegroundDisabled)", "--muted-foreground": "var(--colorNeutralForegroundDisabled)", opacity: "1",
  },
  [`${menu}:focus-visible`]: {
    outline: "2px solid var(--colorStrokeFocus2)", "outline-offset": "-2px",
  },
  [`${button}${scroller}.bg-background`]: { "background-color": "var(--colorNeutralBackground1)" },
  [`${subtle}${enabled}:is(:hover, :focus-visible)`]: buttonState("Hover", "Subtle"),
  [`${subtle}${enabled}${current}`]: buttonState("Selected", "Subtle"),
  // Opening a menu on pointer down can leave :active on the bar instead of the trigger.
  [`${subtle}${enabled}:active, .fluent [data-slot="menubar"]:active > [data-slot="menubar-trigger"][aria-expanded="true"]:hover`]: buttonState("Pressed", "Subtle"),
  [`${secondary}${enabled}:hover`]: buttonState("Hover", "Secondary"),
  [`${secondary}${enabled}:active`]: buttonState("Pressed", "Secondary"),
  [`${outline}${enabled}:hover`]: buttonState("Hover", "Outline"),
  [`${outline}${enabled}:active`]: buttonState("Pressed", "Outline"),
  [`${link}${enabled}:hover`]: { color: "var(--colorBrandForegroundLinkHover)" },
  [`${link}${enabled}:active`]: { color: "var(--colorBrandForegroundLinkPressed)" },
  [`${destructive}${enabled}:hover`]: { "background-color": "var(--colorStatusDangerBackground1)" },
  [`${destructive}${enabled}:active`]: { "background-color": "var(--colorStatusDangerBackground2)" },
  [`.fluent [data-slot="trace-collapsible-trigger"].cursor-pointer:is(${disabled})`]: { cursor: "default" },
  [`.fluent :is(button, a):is(${disabled}) [data-slot="trace-line"][class~="in-[a,button]:cursor-pointer"]`]: { cursor: "inherit" },
  [`:where(.fluent :is(${roles}, ${items})${clickable}).cursor-default`]: { cursor: "pointer" },
  [`${menu}[data-variant="destructive"][class~="data-[variant=destructive]:focus:bg-destructive/10"]:focus`]: {
    "background-color": "var(--accent)",
  },
  [`${menu}:is(${disabled}):is([class~="data-disabled:opacity-50"], [class~="data-[disabled=true]:opacity-50"])`]: { opacity: "1" },
  [`${action}:is(${disabled})[class~="disabled:opacity-50"]`]: { opacity: "1" },
  [`:where(.fluent :is(${toggle}).border-input).bg-transparent`]: { "background-color": "var(--background)" },
  [`${action}[class~="hover:bg-muted"]:active`]: { "background-color": "var(--muted)" },
  [`.fluent ${arrow}:not(:focus-visible, [aria-invalid="true"])`]: { "border-color": "transparent" },
  [`.fluent ${arrow}[class~="hover:bg-muted"]:hover`]: { "background-color": "var(--muted)" },
  [`:where(.fluent ${arrow}).rounded-full`]: { "border-radius": "var(--borderRadiusMedium)" },
  ':where(.fluent [data-slot="carousel-previous"]).-left-12': { left: "var(--spacingHorizontalM)" },
  ':where(.fluent [data-slot="carousel-next"]).-right-12': { right: "var(--spacingHorizontalM)" },
  ':where(.fluent [data-slot="tabs-trigger"])[class~="text-foreground/60"]:where(:not([data-active], :hover))': { color: "var(--muted-foreground)" },
  '.fluent [data-slot="tabs-list"][data-variant="default"] > [data-slot="tabs-trigger"].border-transparent[data-active]:not(:focus-visible)': {
    "border-color": "var(--border)",
  },
  '.fluent [data-slot="tabs-list"][data-variant="line"][class~="group-data-horizontal/tabs:h-8"]:has(> [data-orientation="horizontal"])': {
    height: "calc(var(--lineHeightBase300) + 2 * var(--spacingVerticalM))", "padding-block": "0",
  },
  [`${line}[data-orientation="vertical"].px-1\\.5`]: { "padding-inline-start": "var(--spacingHorizontalM)" },
  [`${line}[class~="group-data-horizontal/tabs:after:inset-x-0"][data-orientation="horizontal"]::after`]: {
    "inset-inline": "var(--spacingHorizontalM)", bottom: "0", height: "var(--strokeWidthThicker)",
  },
  [`${line}[class~="group-data-vertical/tabs:after:inset-y-0"][data-orientation="vertical"]::after`]: {
    "inset-block": "var(--spacingVerticalS)", "inset-inline": "0 auto", width: "var(--strokeWidthThicker)",
  },
  [`${line}:is(${disabled}):is([class~="disabled:opacity-50"], [class~="aria-disabled:opacity-50"])`]: {
    color: "var(--colorNeutralForegroundDisabled)", opacity: "1",
  },
};

export const actionForcedColors = {
  [`${menu}:is(${highlighted}):where(:not(${disabled}))`]: {
    "forced-color-adjust": "none", "background-color": "Highlight", color: "HighlightText",
    "--accent-foreground": "HighlightText", "--destructive": "HighlightText", "--foreground": "HighlightText",
  },
  [`${menu}:is(${disabled})`]: { color: "GrayText" },
  [`${line}::after`]: { "forced-color-adjust": "none", "background-color": "ButtonText" },
  [`${line}:is(${disabled})::after`]: { "background-color": "GrayText" },
};
