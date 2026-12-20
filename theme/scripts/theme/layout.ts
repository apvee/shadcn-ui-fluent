// Nova reduces the physical inset on the add-on side. Mirror only that
// inset, leaving the opposite edge available for the consumer.
const start = ':where(.fluent [data-slot="input-group"]):has(> [data-align="inline-start"]):where(:not(:has(> [data-align="inline-end"]))) > input[class~="px-2.5"]';
const end = ':where(.fluent [data-slot="input-group"]):has(> [data-align="inline-end"]):where(:not(:has(> [data-align="inline-start"]))) > input[class~="px-2.5"]';

export const layoutDefaults = {
  // Anchor the default to the layout, not the spacing candidate. Otherwise
  // md:gap-2 and md:p-4 would repeat the Fluent adjustment at that breakpoint.
  "@utility flex": {
    '&:where(.fluent [data-slot="field"].flex.gap-2)': { "row-gap": "var(--spacingVerticalXXS)" },
  },
  "@utility p-2": {
    "--tw-sort": "padding-inline",
    '&:where(.fluent [data-slot="table-cell"])': { "padding-block": "0" },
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
};

export const layoutComponents = {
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
};

// Release Nova's physical margins so the logical offsets follow the nearest direction.
export const addonMargins = Object.fromEntries(["left", "right"].flatMap((side, index) =>
  [["button", "0.3"], ["kbd", "0.15"]].map(([tag, offset]) => [
    `:where(.fluent [data-slot="input-group-addon"][data-align="inline-${index ? "end" : "start"}"]).p${side[0]}-2[class~="has-[>${tag}]:m${side[0]}-[-${offset}rem]"]:has(> ${tag})`,
    { [`margin-${side}`]: "revert-layer", "--nova-addon-offset": `-${offset}rem` },
  ])));

export const addonInsets = {
  [start]: { "padding-left": "revert-layer" },
  [end]: { "padding-right": "revert-layer" },
};
