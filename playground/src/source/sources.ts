import type { indexSource } from "../../scripts/source/example-sources";

// Match the paths emitted by ComponentPage. Each snippet resolves declarations in its own file.
const sources = import.meta.glob<ReturnType<typeof indexSource>>([
  "../demos/{upstream,audit-upstream,documented}/*.tsx",
  "../demos/local/{pages,extras,previews,documented,sidebar,cards}/*.tsx",
  "../demos/preview/cards/*.tsx",
  "../demos/{AlertIntents,CardAppearances,FieldAppearances}.tsx",
  // These pages link each example directly to its documented source.
  "!../demos/upstream/{data-table,date-picker,typography}-example.tsx",
  "!../demos/documented/language-selector.tsx",
], { query: "?example-source", import: "default" });

export async function loadSource(file: string, title: string, usage?: string) {
  const load = sources["../demos/" + file];
  if (!load) throw new Error("Missing demo file: " + file);
  const { code, examples, fallback } = await load();
  const range = Object.hasOwn(examples, title) ? examples[title] : fallback;
  if (!range) throw new Error(`Missing example "${title}" in ${file}`);
  // Shared templates export a named component. Include its concrete invocation only in Example.
  const snippet = usage ? range.snippet + "\n\nexport default function Demo() {\n  return " + usage + ";\n}" : range.snippet;
  return { code, ...range, snippet };
}
