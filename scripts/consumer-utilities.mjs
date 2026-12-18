// Independent expectations, outside every Tailwind source directory.
export const native = [
  "fluent-intent-info", "fluent-intent-success", "fluent-intent-warning", "fluent-intent-error",
  "fluent-card-filled-alternative", "fluent-card-outline", "fluent-card-subtle",
  "fluent-field-underline", "fluent-field-filled-lighter", "fluent-field-filled-darker",
  "fluent-table-card", "fluent-table-small", "fluent-table-extra-small",
  "fluent-toast-inverted", "fluent-toast-fade",
];
export const roles = {
  "body-1": [14, 20, 400], "body-1-strong": [14, 20, 600], "body-1-stronger": [14, 20, 700],
  "body-2": [16, 22, 400], "caption-1": [12, 16, 400], "caption-1-strong": [12, 16, 600],
  "caption-1-stronger": [12, 16, 700], "caption-2": [10, 14, 400], "caption-2-strong": [10, 14, 600],
  "subtitle-1": [20, 28, 600], "subtitle-2": [16, 22, 600], "subtitle-2-stronger": [16, 22, 700],
  "title-1": [32, 40, 600], "title-2": [28, 36, 600], "title-3": [24, 32, 600],
  "large-title": [40, 52, 600], display: [68, 92, 600],
};
const states = ["hover", "press", "release", "selected", "disabled"];
function treatment(name, expected, tag = "span", steps = []) {
  const fullName = "fluent-" + name;
  const extra = tag === "a" ? ' href="#target"' : "";
  const classes = name.startsWith("border") ? "border " : "";
  const markup = value => `<${tag}${extra} class="${classes}${value}">Sample</${tag}>`;
  return { name: fullName, markup: markup(fullName), negative: markup(""), steps,
    expected, allowed: Object.keys(expected) };
}
function status(name, role) {
  return treatment("status-" + name, {
    color: `colorStatus${role}Foreground1`, backgroundColor: `colorStatus${role}Background1`,
    borderTopColor: `colorStatus${role}Border1`, borderTopStyle: "solid", borderTopWidth: "1px",
  });
}
const focus = { outlineColor: "colorStrokeFocus2", outlineStyle: "solid", outlineWidth: "2px" };
export const utilityCases = [
  treatment("surface-inverted", { backgroundColor: "colorNeutralBackgroundInverted", color: "colorNeutralForegroundInverted2" }),
  treatment("surface-brand-subtle", { backgroundColor: "colorBrandBackground2", color: "colorNeutralForeground1" }),
  treatment("foreground-brand", { color: "colorCompoundBrandForeground1" }),
  treatment("foreground-success", { color: "colorStatusSuccessForeground1" }),
  treatment("foreground-warning", { color: "colorStatusWarningForeground1" }),
  treatment("foreground-error", { color: "colorStatusDangerForeground2" }),
  treatment("foreground-invalid", { color: "colorPaletteRedForeground1" }),
  treatment("border-subtle", { borderTopColor: "colorNeutralStroke2" }),
  treatment("border-interactive", { borderTopColor: "colorNeutralStroke1" }, "button", states),
  status("success", "Success"), status("warning", "Warning"), status("error", "Danger"),
  treatment("link", { color: "colorBrandForegroundLink", textDecorationLine: "underline" }, "a", states),
  treatment("interactive", { color: "colorNeutralForeground1", backgroundColor: "colorNeutralBackground1" }, "button", states),
  treatment("interactive-subtle", { color: "colorNeutralForeground2", backgroundColor: "colorSubtleBackground" }, "button", states),
  treatment("focus", { ...focus, outlineOffset: "2px" }, "button", ["Tab"]),
  treatment("focus-inset", { ...focus, outlineOffset: "-2px" }, "button", ["Tab"]),
];

export const optional = [...Object.keys(roles).map(role => "fluent-type-" + role), ...utilityCases.map(item => item.name)];
const caption = "fluent-type-caption-1";
const names = (...names) => ({ names, source: names.join(" ") });
export const scans = {
  none: names(), two: names("fluent-intent-warning", caption), all: names(...native, ...optional),
  ...Object.fromEntries(optional.map(name => ["single/" + name, names(name)])),
  "mix/success": names("fluent-status-success", caption),
  "mix/link": names("fluent-link", "fluent-focus"),
  "mix/toggle": names("fluent-interactive", "fluent-border-interactive", "fluent-focus-inset"),
  "mix/message": names("fluent-foreground-warning", "fluent-foreground-brand"),
  "mix/panel": names("fluent-interactive-subtle", "fluent-focus-inset", "fluent-foreground-error", caption),
  dynamic: { names: [], source: 'const role = "fluent-type-" + suffix' },
  comment: { names: [caption], source: "// " + caption },
  responsive: { names: [], source: "md:" + caption },
  "control/stripped": names(), "control/core": names(),
};
