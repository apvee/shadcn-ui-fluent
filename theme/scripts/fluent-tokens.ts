import assert from "node:assert/strict";
import { tokens, webDarkTheme, webLightTheme, type Theme } from "@fluentui/react-theme";

export type Token = keyof Theme;

type TokenEntry = {
  ref: string;
  property: string;
  light: string;
  dark: string;
  source: "web-theme" | "reference";
};

const referenceFallbacks = new Set<string>([
  "zIndexBackground", "zIndexContent", "zIndexOverlay", "zIndexPopup",
  "zIndexMessages", "zIndexFloating", "zIndexPriority", "zIndexDebug",
] satisfies Token[]);

export function parseReference(ref: string) {
  const match = /^var\((--[A-Za-z0-9_-]+)(?:,\s*([0-9]+))?\)$/.exec(ref);
  assert(match, `Unsupported Fluent token reference: ${ref}`);
  const [, property, fallback] = match;
  return fallback === undefined ? { property } : { property, fallback };
}

export function createTokenManifest<Key extends string>(
  refs: Record<Key, string>,
  light: Partial<Record<Key, string | number>>,
  dark: Partial<Record<Key, string | number>>,
): Record<Key, TokenEntry> {
  const keys = (Object.keys(refs) as Key[]).sort();
  const expected = keys.filter((key) => !referenceFallbacks.has(key));
  for (const theme of [light, dark]) {
    assert.deepEqual(Object.keys(theme).sort(), expected, "Missing or unexpected Fluent web theme token");
  }
  const properties = new Set<string>();
  const entries = keys.map((key) => {
    const ref = refs[key];
    const { property, fallback } = parseReference(ref);
    assert(!properties.has(property), `Duplicate Fluent variable ${property}`);
    properties.add(property);
    assert.equal(fallback !== undefined, referenceFallbacks.has(key), `Unexpected reference fallback for ${key}`);
    return [key, {
      ref,
      property,
      light: String(light[key] ?? fallback),
      dark: String(dark[key] ?? fallback),
      source: fallback === undefined ? "web-theme" : "reference",
    }];
  });
  return Object.fromEntries(entries) as Record<Key, TokenEntry>;
}

const refs: Record<Token, string> = tokens;
export const tokenManifest = createTokenManifest(refs, webLightTheme, webDarkTheme);
export const tokenKeys = Object.keys(tokenManifest) as Token[];
assert(tokenKeys.length === 467 && tokenKeys.filter((key) => tokenManifest[key].source === "web-theme").length === 459,
  "Fluent token catalog changed. Review the pinned provider declarations.");

// Accent overrides need distinct names even when the stock theme values coincide.
export const accentTokens = [
  "colorBrandBackground", "colorBrandBackgroundHover", "colorBrandBackgroundPressed",
  "colorBrandBackground2", "colorBrandBackgroundInvertedSelected",
  "colorBrandForegroundLink", "colorBrandForegroundLinkHover", "colorBrandForegroundLinkPressed",
  "colorBrandStroke1", "colorBrandStroke2Contrast",
  "colorCompoundBrandBackground", "colorCompoundBrandBackgroundHover", "colorCompoundBrandBackgroundPressed",
  "colorCompoundBrandStroke", "colorCompoundBrandStrokeHover", "colorCompoundBrandStrokePressed",
  "colorCompoundBrandForeground1", "colorCompoundBrandForeground1Hover", "colorCompoundBrandForeground1Pressed",
  "colorNeutralForeground2BrandSelected",
] as const satisfies readonly Token[];

// The first token in sorted order owns each shared light/dark default.
// Accents always keep independent, stable names for palette overrides.
const accents = new Set<Token>(accentTokens);
export const isAccent = (key: Token) => accents.has(key);
const owners = new Map<string, Token>();
const defaults = new Map<Token, Token>();
for (const key of tokenKeys) {
  const { light, dark } = tokenManifest[key];
  if (isAccent(key) || light === dark) continue;
  const pair = JSON.stringify([light, dark]);
  const owner = owners.get(pair) ?? key;
  owners.set(pair, owner);
  defaults.set(key, owner);
}
export const fallbackOwner = (key: Token) => isAccent(key) ? key : defaults.get(key);

// Number emitted names first, reserving unique names for the rest of the catalog.
const ordered = new Set([...owners.values(), ...tokenKeys]);
const ids = new Map(Array.from(ordered, (key, index) => [key, index]));
export const fallbackName = (key: Token) =>
  isAccent(key) ? `--nova-fallback-${key}` : `--nova-f-${ids.get(key)}`;
