import { tokens, webLightTheme } from "@fluentui/react-theme";

// The numerical scale is intentionally sparse. Width, position and line
// height keep using Tailwind's --spacing, including in custom themes.
const levels = [
  ["2xs", 0.5, "XXS"], ["xs", 1, "XS"], ["sm-nudge", 1.5, "SNudge"],
  ["sm", 2, "S"], ["md-nudge", 2.5, "MNudge"], ["md", 3, "M"],
  ["lg", 4, "L"], ["xl", 5, "XL"], ["2xl", 6, "XXL"], ["3xl", 8, "XXXL"],
] as const;

export const spaceDefaults: Record<string, string> = {};
export const spaces: Record<string, string> = {};
export const relativeSpaces: Record<string, string> = {};
export const spacingSteps: Record<string, string> = {};

for (const [size, step, suffix] of levels) {
  for (const [axis, direction] of [["x", "Horizontal"], ["y", "Vertical"]] as const) {
    const key = `spacing${direction}${suffix}` as const;
    const name = `--space-${axis}-${size}`;
    spaceDefaults[name] = `${parseFloat(webLightTheme[key]) / 16}rem`;
    spaces[name] = tokens[key];
    // Tailwind represents fractional theme keys with an underscore.
    const scaled = `--nova-${axis}-${String(step).replace(".", "_")}`;
    relativeSpaces[scaled] = `calc(var(${name})/16px*1rem)`;
    spacingSteps[scaled] = `--spacing(${step})`;
  }
}

const sides = [
  ["", "", "yx"], ["x", "-inline", "x"], ["y", "-block", "y"],
  ["s", "-inline-start", "x"], ["e", "-inline-end", "x"],
  ["bs", "-block-start", "y"], ["be", "-block-end", "y"],
  ["l", "-left", "x"], ["r", "-right", "x"], ["t", "-top", "y"], ["b", "-bottom", "y"],
];
export const supports = "@supports (scale:calc(1px/1px))";
const target = "&:where(.fluent,.fluent *)";
function directional(name: string, property: string, axes: string) {
  // Tailwind prefers a property-specific token over the shared spacing scale.
  const family = name.startsWith("gap") ? "gap" : property.split("-")[0];
  const explicit = `--${family}-*,--spacing-*`;
  const signed = (value: string) => name.startsWith("-") ? `calc(${value} * -1)` : value;
  const values = [...axes].map(axis => signed(`--value(${explicit},--nova-${axis}-*)`));
  // A consumer token can already contain the entire shorthand. Resolve it
  // once so e.g. gap-wide keeps its two values instead of expanding to four.
  const shorthand = axes.length === 2 ? ` ${property}: ${signed(`--value(${explicit})`)};` : "";
  return `@utility ${name}-* { ${property}: ${values.join(" ")};${shorthand} }`;
}

// Scope proximity wins over Tailwind's zero-specificity child rules. Cover
// unmapped steps too so a responsive reset can replace a mapped base step.
function space(axis: string, edge: string) {
  const name = `space-${axis}`;
  const value = `--nova-${name}`;
  const reverse = `${value}-reverse`;
  function scoped(utility: string, declarations: string) {
    return `@utility ${utility} {
  ${supports} {
    @scope (${target}) {
      :where(& > :not(:last-child)) {
        ${declarations}
      }
    }
  }
}`;
  }
  return [...["", "-"].map(sign => {
    const resolved = `--value(--space-*, --spacing-*, --nova-${axis}-*, --nova-unit-*, [*])`;
    return scoped(`${sign}${name}-*`, `${value}: calc(--value(number) * var(--spacing)${sign ? " * -1" : ""});
        ${value}: ${sign ? `calc(${resolved} * -1)` : resolved};
        ${reverse}: 0;
        margin-${edge}-start: calc(var(${value}) * var(${reverse}));
        margin-${edge}-end: calc(var(${value}) * (1 - var(${reverse})));`);
  }), scoped(`${name}-reverse`, `${reverse}: 1;`)];
}

export const spacingUtilities = [
  ...["p", "m", "-m"].flatMap(prefix => sides.map(([suffix, side, axes]) =>
    directional(prefix + suffix, (prefix === "p" ? "padding" : "margin") + side, axes))),
  directional("gap", "gap", "yx"),
  directional("gap-x", "column-gap", "x"),
  directional("gap-y", "row-gap", "y"),
  ...space("x", "inline"),
  ...space("y", "block"),
].join("\n");
