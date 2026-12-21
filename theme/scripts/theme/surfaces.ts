const alert = '.fluent [data-slot="alert"]';
const card = '.fluent [data-slot="card"]';
const action = 'a[href], button, [role="button"], [role="link"]';
// A selectable child must never select or disable its parent card.
const selection = (state: string) => {
  const box = "[data-card-selection]" + state;
  return `:has(> ${box}, > label > ${box}, > [data-slot="card-header"] ${box})`;
};
const interactive = `${card}:where(${action}, :is(${action}) > *, ${selection(":enabled")}):where(:not(:disabled, [aria-disabled="true"], [aria-disabled="true"] *, :disabled *))`;
const selected = card + selection(":enabled:checked");
const disabled = card + selection(":disabled");
const table = '.fluent [data-slot="table"]';
export const tableCellHeight = "calc(var(--nova-table-height) + var(--nova-table-stroke))";
const tableCard = (size = "") => `.fluent [data-slot="table-container"]:has(> [data-slot="table"].fluent-table-card${size})`;
const row = '.fluent :is(tbody, [data-slot="table-body"]) > [data-slot="table-row"]';
const sort = '.fluent [data-slot="table-head"][aria-sort]';

function intent(status: "Success" | "Warning" | "Danger") {
  return {
    "--nova-alert-icon": `var(--colorStatus${status}Foreground${status === "Warning" ? 3 : 1})`,
    "background-color": `var(--colorStatus${status}Background1)`,
    "border-color": `var(--colorStatus${status}Border1)`,
  };
}

function cardColors(background: string, foreground = "NeutralForeground1") {
  return {
    "--nova-card-hover": `var(--color${background}Hover)`,
    "--nova-card-pressed": `var(--color${background}Pressed)`,
    "--nova-card-selected": `var(--color${background}Selected)`,
    "--nova-card-hover-text": `var(--color${foreground}Hover)`,
    "--nova-card-selected-text": `var(--color${foreground}Selected)`,
  };
}

export const surfaceComponents = {
  [alert]: { "--nova-alert-icon": "var(--colorNeutralForeground3)" },
  [interactive]: cardColors("NeutralBackground1"),
  [`${interactive}:focus-visible, ${card}${selection(":enabled:focus-visible")}`]: {
    outline: "2px solid var(--colorStrokeFocus2)", "outline-offset": "-2px",
  },
  [`${interactive}.fluent-card-filled-alternative`]: cardColors("NeutralBackground2", "NeutralForeground2"),
  [`${interactive}.fluent-card-outline`]: cardColors("TransparentBackground"),
  [`${interactive}.fluent-card-subtle`]: cardColors("SubtleBackground"),
  [`${card}:where(.fluent-card-outline, ${selection("")})`]: { position: "relative" },
  // Paint the stroke over full-bleed images without shifting content.
  [`${card}:where(.fluent-card-outline, ${selection(":is(:checked, :disabled)")})::after`]: {
    content: '""', position: "absolute", inset: "0", "pointer-events": "none",
    border: "var(--stroke-thin) solid var(--colorNeutralStroke1)", "border-radius": "inherit",
  },
  [`${interactive}.fluent-card-outline:hover::after`]: { "border-color": "var(--colorNeutralStroke1Hover)" },
  [`${interactive}.fluent-card-outline:active::after`]: { "border-color": "var(--colorNeutralStroke1Pressed)" },
  [`${selected}::after`]: { "border-color": "var(--colorNeutralStroke1Selected)" },
  [`${disabled}::after`]: { "border-color": "var(--colorNeutralStrokeDisabled)" },

  // The scroll container keeps the surface fixed when columns overflow.
  [tableCard()]: {
    "background-color": "var(--card)", "border-radius": "var(--borderRadius2XLarge)", "box-shadow": "var(--shadow4)",
  },
  [tableCard(".fluent-table-small")]: { "border-radius": "var(--borderRadiusXLarge)" },
  [tableCard(".fluent-table-extra-small")]: { "border-radius": "var(--borderRadiusMedium)" },
  [table]: {
    "--nova-table-height": "44px", "--nova-table-stroke": "var(--stroke-thin)",
    color: "var(--foreground)", "font-size": "var(--text-sm)", "line-height": "var(--text-sm--line-height)",
  },
  [`${table}.fluent-table-small`]: { "--nova-table-height": "34px" },
  [`${table}.fluent-table-extra-small`]: { "--nova-table-height": "24px", "--nova-table-stroke": "0px" },
  '.fluent [data-slot="table-cell"]': { height: tableCellHeight },
  '.fluent [data-slot="table-row"]': { "border-color": "var(--colorNeutralStroke2)" },
};

export const surfaceUtilities = {
  [`${alert}.bg-card`]: { "background-color": "var(--colorNeutralBackground3)", "border-color": "var(--colorNeutralStroke1)" },
  [`${alert}.text-destructive`]: { color: "var(--foreground)" },
  [`${alert}:is(.fluent-intent-error, .text-destructive:where(:not(.fluent-intent-info, .fluent-intent-success, .fluent-intent-warning)))`]: intent("Danger"),
  [`${alert}.fluent-intent-success`]: intent("Success"),
  [`${alert}.fluent-intent-warning`]: intent("Warning"),
  [`${alert} > svg`]: { color: "var(--nova-alert-icon)", translate: "none" },
  [`${alert} > svg:not([class*="size-"])`]: { width: "var(--fontSizeBase500)", height: "var(--fontSizeBase500)" },
  [`${alert} [data-slot="alert-description"].text-muted-foreground`]: { color: "inherit" },

  [`${card}.fluent-card-filled-alternative`]: { "background-color": "var(--colorNeutralBackground2)" },
  [`${card}.fluent-card-outline`]: { "background-color": "var(--colorTransparentBackground)", "box-shadow": "none" },
  [`${card}.fluent-card-subtle`]: { "background-color": "var(--colorSubtleBackground)", "box-shadow": "none" },
  [`${interactive}:hover`]: { "background-color": "var(--nova-card-hover)", color: "var(--nova-card-hover-text)" },
  [`${interactive}:hover:not(.fluent-card-outline, .fluent-card-subtle)`]: { "box-shadow": "var(--shadow8)" },
  [`${interactive}:active`]: { "background-color": "var(--nova-card-pressed)" },
  [selected]: { "background-color": "var(--nova-card-selected)" },
  [`${selected}:hover`]: { color: "var(--nova-card-selected-text)" },
  [disabled]: {
    color: "var(--colorNeutralForegroundDisabled)", "background-color": "var(--colorNeutralBackgroundDisabled)", "box-shadow": "var(--shadow2)",
  },
  [`${disabled}.fluent-card-outline`]: { "background-color": "var(--colorTransparentBackground)", "box-shadow": "none" },

  [`${table}.fluent-table-extra-small`]: { "font-size": "var(--text-xs)", "line-height": "var(--text-xs--line-height)" },
  '.fluent [data-slot="table-row"].border-b': { "border-bottom-width": "var(--nova-table-stroke)" },
  '.fluent [data-slot="table-header"] > [data-slot="table-row"][class~="hover:bg-muted/50"]:hover': { "background-color": "var(--colorSubtleBackground)" },
  [`${row}[class~="hover:bg-muted/50"]:hover`]: { color: "var(--colorNeutralForeground1Hover)", "background-color": "var(--colorSubtleBackgroundHover)" },
  [`${row}:has(> [data-slot="table-cell"] > [aria-expanded="true"])`]: { "background-color": "var(--colorSubtleBackgroundSelected)" },
  [`${row}:where([role="button"], [role="link"]):active:where(:not([aria-disabled="true"]))`]: {
    color: "var(--colorNeutralForeground1Pressed)", "background-color": "var(--colorSubtleBackgroundPressed)",
  },
  [`${row}:is([data-state="selected"], [aria-selected="true"])`]: {
    color: "var(--foreground)", "background-color": "var(--colorBrandBackground2)", "border-color": "var(--colorTransparentStrokeInteractive)",
  },
  [`${sort}:has(> [data-slot="button"])`]: { "padding-inline": "0" },
  [`${sort} > [data-slot="button"]:enabled`]: {
    width: "100%", "justify-content": "start", gap: "var(--spacingHorizontalXS)",
    "padding-inline": "var(--spacingHorizontalS)", border: "0", "border-radius": "0", font: "inherit", color: "inherit",
  },
  '.fluent [data-slot="table-footer"].border-t': { "border-top-width": "var(--nova-table-stroke)", "background-color": "var(--secondary)" },
  '.fluent [data-slot="table-caption"].text-sm': { "font-size": "var(--text-xs)", "line-height": "var(--text-xs--line-height)" },
};
