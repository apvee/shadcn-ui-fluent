import type { indexSource } from "../../scripts/example-sources";

const sources = import.meta.glob<ReturnType<typeof indexSource>>([
  "../demos/{upstream,audit-upstream,documented}/*.tsx",
  "../demos/local/{pages,extras,previews,documented,sidebar,cards}/*.tsx",
  "../demos/preview/cards/*.tsx",
  "../demos/{AlertIntents,CardAppearances,FieldAppearances}.tsx",
  "!../demos/documented/language-selector.tsx",
], { query: "?example-source", import: "default" });

export async function loadSource(file: string, title: string) {
  const load = sources["../demos/" + file];
  if (!load) throw new Error("Missing demo file: " + file);
  const { code, examples, fallback } = await load();
  const range = Object.hasOwn(examples, title) ? examples[title] : fallback;
  if (!range) throw new Error(`Missing example "${title}" in ${file}`);
  const snippet = code.split(/\r?\n/).slice(range.start - 1, range.end).join("\n");
  return { code, snippet, ...range };
}
