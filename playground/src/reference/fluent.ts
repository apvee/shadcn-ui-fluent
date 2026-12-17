import { typographyStyles } from "@fluentui/react-theme";

type Extension = {
  target: string;
  attribute: string;
  values: string[];
  description: string;
  example: string;
};

function appearance(target: string, note = ""): Extension {
  const values = ["filled-lighter", "filled-darker"];
  if (target !== "Textarea") values.unshift("underline");
  const example = target === "InputGroup"
    ? '<InputGroup data-appearance="filled-darker">\n  <InputGroupInput />\n</InputGroup>'
    : '<' + target + ' data-appearance="filled-lighter" />';
  return {
    target, attribute: "data-appearance", values, example,
    description: "Defaults to Outline. Filled surfaces hide the resting stroke. " + note,
  };
}

const table: Extension[] = [
  {
    target: "Table", attribute: "data-size", values: ["medium", "small", "extra-small"],
    description: "Medium is the default. Minimum cell content heights are 44, 34 and 24 px respectively. Rows grow with their content.",
    example: '<Table data-size="small">…</Table>',
  },
  {
    target: "Table", attribute: "data-appearance", values: ["card"],
    description: "The default is flat. Card adds a shadow and rounds the table container to 12, 8 or 4 px by default, depending on density. Keep filters and pagination outside. Use aria-selected on TableRow for selected rows.",
    example: '<Table data-appearance="card" data-size="extra-small">…</Table>',
  },
];

export const typographyRoles = Object.keys(typographyStyles).map(name =>
  name.replace(/([A-Z0-9])/g, "-$1").toLowerCase()
);

export const extensions: Record<string, Extension[]> = {
  typography: [{
    target: "h2", attribute: "data-typography", values: typographyRoles,
    description: "Use any semantic text element. The role sets font family, size, line height and weight. Explicit Tailwind utilities can override each property.",
    example: '<h2 data-typography="large-title">Project settings</h2>',
  }],
  alert: [{
    target: "Alert", attribute: "data-intent", values: ["info", "success", "warning", "error"],
    description: "Defaults to info, or error with the destructive variant. A recognized intent takes precedence over that fallback.",
    example: '<Alert data-intent="success" role="status">Saved</Alert>',
  }],
  card: [
    {
      target: "Card", attribute: "data-appearance", values: ["filled-alternative", "outline", "subtle"],
      description: "Omit for Filled. Use the regular size prop for the radius. Card emits data-size automatically.",
      example: '<Card data-appearance="outline" size="sm">…</Card>',
    },
    {
      target: "Native checkbox inside Card", attribute: "data-card-selection", values: ["present"],
      description: "Omit for a regular card. When present, the card reflects the checkbox’s checked and disabled states. Remove the attribute to opt out, even the string “false” counts as present.",
      example: '<Card className="relative">\n  <label><input type="checkbox" data-card-selection="" /> Include report</label>\n</Card>',
    },
  ],
  input: [appearance("Input")],
  textarea: [appearance("Textarea", "Underline falls back to Outline for multiline text.")],
  "input-group": [appearance("InputGroup", "Apply to the frame to include addons. Underline works only with single-line inputs.")],
  combobox: [appearance("ComboboxInput", "The parent group reads this attribute only when it has no appearance of its own.")],
  select: [appearance("SelectTrigger", "The popup is unchanged.")],
  "native-select": [appearance("NativeSelect", "The system picker is unchanged.")],
  table,
  "data-table": table,
};
