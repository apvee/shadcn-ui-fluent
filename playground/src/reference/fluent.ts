type Extension = {
  target: string;
  values: string[];
  description: string;
  example: string;
} & ({ kind: "class"; axis: string } | { kind: "structural"; attribute: string });

function appearance(target: string, note = ""): Extension {
  const values = ["fluent-field-filled-lighter", "fluent-field-filled-darker"];
  if (target !== "Textarea") values.unshift("fluent-field-underline");
  const example = target === "InputGroup"
    ? '<InputGroup className="fluent-field-filled-darker">\n  <InputGroupInput />\n</InputGroup>'
    : '<' + target + ' className="fluent-field-filled-lighter" />';
  return {
    target, kind: "class", axis: "Appearance", values, example,
    description: "Defaults to Outline. Filled surfaces hide the resting stroke. " + note,
  };
}

const table: Extension[] = [
  {
    target: "Table", kind: "class", axis: "Density", values: ["fluent-table-small", "fluent-table-extra-small"],
    description: "Medium keeps stock sizing. Small and Extra small set row minima of 34 and 24 px. Rows grow with their content.",
    example: '<Table className="fluent-table-small">…</Table>',
  },
  {
    target: "Table", kind: "class", axis: "Surface", values: ["fluent-table-card"],
    description: "The default is flat. Card adds a shadow and rounds the table container to 4 px for Medium and 2 px for both compact densities with the web themes. Keep filters and pagination outside. Use aria-selected on TableRow for selected rows.",
    example: '<Table className="fluent-table-card fluent-table-extra-small">…</Table>',
  },
];

export const typographyClasses = {
  "body-1": "fluent-type-body-1",
  "body-1-strong": "fluent-type-body-1-strong",
  "body-1-stronger": "fluent-type-body-1-stronger",
  "body-2": "fluent-type-body-2",
  "caption-1": "fluent-type-caption-1",
  "caption-1-strong": "fluent-type-caption-1-strong",
  "caption-1-stronger": "fluent-type-caption-1-stronger",
  "caption-2": "fluent-type-caption-2",
  "caption-2-strong": "fluent-type-caption-2-strong",
  "subtitle-1": "fluent-type-subtitle-1",
  "subtitle-2": "fluent-type-subtitle-2",
  "subtitle-2-stronger": "fluent-type-subtitle-2-stronger",
  "title-1": "fluent-type-title-1",
  "title-2": "fluent-type-title-2",
  "title-3": "fluent-type-title-3",
  "large-title": "fluent-type-large-title",
  "display": "fluent-type-display",
} as const;

export const typographyRoles = Object.keys(typographyClasses) as (keyof typeof typographyClasses)[];

export const extensions: Record<string, Extension[]> = {
  typography: [{
    target: "h2", kind: "class", axis: "Text role", values: Object.values(typographyClasses),
    description: "Use any semantic text element. The role sets font family, size, line height and weight. Explicit Tailwind utilities can override each property.",
    example: '<h2 className="fluent-type-large-title">Project settings</h2>',
  }],
  alert: [{
    target: "Alert", kind: "class", axis: "Intent", values: ["fluent-intent-info", "fluent-intent-success", "fluent-intent-warning", "fluent-intent-error"],
    description: "Defaults to info, or error with the destructive variant. Use fluent-intent-info to keep a destructive alert neutral.",
    example: '<Alert className="fluent-intent-success" role="status">Saved</Alert>',
  }],
  card: [
    {
      target: "Card", kind: "class", axis: "Surface", values: ["fluent-card-filled-alternative", "fluent-card-outline", "fluent-card-subtle"],
      description: "Omit for Filled. The size prop sets --card-spacing to four Tailwind units by default and three for sm. Both sizes use rounded-xl.",
      example: '<Card className="fluent-card-outline" size="sm">…</Card>',
    },
    {
      target: "Native checkbox inside Card", kind: "structural", attribute: "data-card-selection", values: ["present"],
      description: "Omit for a regular card. When present, the card reflects the checkbox’s checked and disabled states. Remove the attribute to opt out, even the string “false” counts as present.",
      example: '<Card className="relative">\n  <label><input type="checkbox" data-card-selection="" /> Include report</label>\n</Card>',
    },
  ],
  input: [appearance("Input")],
  textarea: [appearance("Textarea", "Use only filled choices for multiline text.")],
  "input-group": [appearance("InputGroup", "Apply to the frame to include addons. Underline works only with single-line inputs.")],
  combobox: [appearance("ComboboxInput", "ComboboxInput passes className to the surrounding input group. Keep the ID and validation on the input.")],
  select: [appearance("SelectTrigger", "The popup is unchanged.")],
  "native-select": [appearance("NativeSelect", "NativeSelect passes className to its wrapper. The system picker is unchanged.")],
  table,
  "data-table": table,
  toast: [
    {
      target: "Toast", kind: "class", axis: "Surface", values: ["fluent-toast-inverted"],
      description: "Use the inverted surface and matching text for the message and close control.",
      example: '<Toast toast={item} className="fluent-toast-inverted">…</Toast>',
    },
    {
      target: "Toast", kind: "class", axis: "Motion", values: ["fluent-toast-fade"],
      description: "Fade a single notification in place with limit={1} on ToastProvider. Keep the default motion for stacks.",
      example: '<Toast toast={item} className="fluent-toast-fade">…</Toast>',
    },
  ],
};
