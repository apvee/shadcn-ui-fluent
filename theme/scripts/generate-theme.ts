import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { tokens as references, typographyStyles } from "@fluentui/react-theme";
import { relativeSpaces, spacingSteps, spacingUtilities, supports } from "./spacing.ts";
import { defaults, palette, radius, semanticTokens, shadows, tailwindTokens, themeAliases } from "./tailwind.ts";

function rule(selector: string, values: Record<string, string>) {
  return `${selector} {
${Object.entries(values).map(([name, value]) => `  ${name}: ${value};`).join("\n")}
}
`;
}

const skin = ".fluent";
const boundary = `:is(${skin}, ${skin} .fui-FluentProvider, ${skin} [data-token-boundary])`;

const scoped: Record<string, string> = {
  ...tailwindTokens,
  // Inline aliases expand into utilities. Direct CSS reads also need a local
  // definition, otherwise they inherit the value computed at the document root.
  ...Object.fromEntries(Object.entries(semanticTokens).flatMap(([alias, key]) => [
    [`--${alias}`, references[key]], [`--color-${alias}`, `var(--${alias})`],
  ])),
  "--default-font-family": references.fontFamilyBase,
  "--default-mono-font-family": references.fontFamilyMonospace,
  "--font-sans": references.fontFamilyBase,
  "--font-mono": references.fontFamilyMonospace,
  "--nova-font-sans": references.fontFamilyBase,
  "--nova-font-mono": references.fontFamilyMonospace,
  "--font-heading": references.fontFamilyBase,
  "--nova-inner": references.colorNeutralShadowKey,
  "--nova-focus-width": references.strokeWidthThin,
  "--radius": radius.lg,
  ...Object.fromEntries(Object.entries(radius).flatMap(([size, value]) => [
    [`--nova-radius-${size}`, value], [`--radius-${size}`, value],
  ])),
  ...Object.fromEntries(Object.entries(shadows).flatMap(([size, key]) => [
    [`--shadow-${size}`, references[key]],
    [`--nova-shadow-${size === "2xs" ? "xs" : size}`, references[key]],
  ])),
  ...Object.fromEntries(["2xs", "xs", "sm"].map(size => [
    `--inset-shadow-${size}`, `var(--nova-inset-shadow-${size})`,
  ])),
};

// Use the original four longhands so application tracking and font features survive.
const textRules = Object.entries(typographyStyles).map(([name, style]) => {
  const role = name.replace(/([A-Z0-9])/g, "-$1").toLowerCase();
  const values = Object.fromEntries(Object.entries(style).map(([key, value]) => {
    const property = key.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
    return [property, value];
  }));
  const scopedText = rule(`:where(${skin}) &`, values).trimEnd().replace(/^/gm, "  ");
  return `@utility fluent-type-${role} {\n${scopedText}\n}\n`;
});

const colors = palette();
// Before Griffel loads, match FluentProvider's initial paint. Detached portal
// containers inherit the same typography without painting an opaque backdrop.
const provider = ":where(.fui-FluentProvider.fluent)";
const portal = ":where([data-apvee-section][data-base-ui-portal])";
// Reset a dark host's scheme for light sections. In forced colors the system
// chooses the palette, including native control borders and selection colors.
const schemes = [
  rule(`:where(${skin})`, { "color-scheme": "light" }),
  rule(`:where(${skin}.dark)`, { "color-scheme": "dark" }),
].join("").trimEnd().replace(/^/gm, "  ");
const initialStyles = [
  `@media (forced-colors: none) {\n${schemes}\n}\n`,
  rule(provider, { "background-color": references.colorNeutralBackground1 }),
  rule(`${provider},\n${portal}`, {
    color: references.colorNeutralForeground1,
    "font-family": references.fontFamilyBase,
    "font-size": references.fontSizeBase300,
    "line-height": references.lineHeightBase300,
    "font-weight": references.fontWeightRegular,
    "text-align": "start",
  }),
].join("").trimEnd().replace(/^/gm, "  ");

// Keep native shadow stacks, rings and the plugin's animation shorthands.
// An explicit tint uses Tailwind's two-layer geometry because an opaque
// Fluent elevation can contain any number of already-colored layers.
// Do not inherit a parent tint when a modifier bypasses the static utility.
const effects = `@property --nova-elevation {
  syntax: "*";
  inherits: false;
}
@utility shadow-* {
  --nova-tint: --value(--color-*, [color]);
  --nova-tint: color-mix(in oklab, --value(--color-*, [color]) calc(--modifier(number) * 1%), transparent);
  --nova-tint: color-mix(in oklab, --value(--color-*, [color]) --modifier([*]), transparent);
  --nova-tint: color-mix(in oklab, --value(--color-*, [color]) calc(--modifier([number]) * 100%), transparent);
  --nova-elevation: 0 1px 3px var(--nova-tint), 0 1px 2px -1px var(--nova-tint);
}
`;

// Keep explicit durations in the parent layer. Applying the public duration
// utility also sets transition-duration, which is not an animation default.
const motion = `@utility animate-* {
  @layer defaults {
    &:where(.fluent,.fluent *) {
      --nova-time: --value(--nova-time-*);
      @apply duration-(--nova-time);
      transition-duration: revert-layer;
    }
  }
}`;

const css = [
  "/* Generated by pnpm build. Token names and values come from @fluentui/react-theme. */\n",
  `@layer base {\n${initialStyles}\n}\n`,
  // One feature query avoids one generated fallback per derived shade in Tailwind 4.
  `@supports (color: color-mix(in oklab, red, blue)) {\n${rule(boundary, colors)}}\n`,
  rule(boundary, scoped),
  `${supports} {\n${rule(boundary, relativeSpaces)}}\n`,
  rule("@theme", defaults),
  rule("@theme inline", Object.fromEntries(
    Object.entries(themeAliases).map(([name, value]) => [`--${name}`, value]),
  )),
  // The root may be supplied by a provider or a server outside the source scan.
  '@source inline("fluent");\n',
  ...textRules,
  rule("@theme reference", spacingSteps),
  rule("@theme inline reference", {
    "--color-current": "currentColor",
    "--color-transparent": "transparent",
    "--nova-unit-px": "1px",
    "--nova-time-in": references.durationFast,
    "--nova-time-out": references.durationFast,
    ...Object.fromEntries(["accordion-up", "accordion-down", "collapsible-up", "collapsible-down"]
      .map(name => ["--nova-time-" + name, references.durationNormal])),
    "--shadow": `var(--nova-elevation, ${themeAliases["shadow-sm"]})`,
    "--shadow-inner": "inset 0 2px 4px var(--nova-inner, rgb(0 0 0 / 0.05))",
  }),
  effects, motion,
  spacingUtilities + "\n",
].join("\n");

const output = new URL("../css/fluent.generated.css", import.meta.url);

if (process.argv.includes("--report")) {
  console.log(JSON.stringify({ references, semanticTokens, radius, shadows, defaults, tailwindTokens, palette: colors }, null, 2));
} else if (process.argv.includes("--check")) {
  assert.equal(css, readFileSync(output, "utf8"), "Regenerate Fluent CSS with pnpm build");
} else {
  writeFileSync(output, css);
}
