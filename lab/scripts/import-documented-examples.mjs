import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const checkout = process.argv[2];
if (!checkout) throw new Error("Usage: node scripts/import-documented-examples.mjs <shadcn checkout>");

const source = path.join(checkout, "apps/v4");
const output = new URL("../src/demos/documented/", import.meta.url);
const upstream = new URL("../src/demos/upstream/", import.meta.url);
const pages = ["data-table", "date-picker", "typography"];
const generated = "// Imported from the pinned shadcn Base UI documentation.\n";

function adapt(code) {
  return code
    .replace(/@\/styles\/base-nova\/ui(?:-rtl)?\//g, "@/components/ui/")
    .replaceAll("@/components/language-selector", "@/demos/documented/language-selector");
}

// Both pinned payment examples use the same controls and sortable email column.
function adaptDataTable(example) {
  return example
    .replace(/^(    columns(?:: rtlColumns)?,)$/m, "$1\n    initialState: { pagination: { pageIndex: 0, pageSize: 3 } },")
    .replace('import { ArrowUpDown,', `import { TableDensity } from "@/demos/TableDensity"
import { tableSort } from "@/demos/table-sort"
import {`)
    .replace('  const [sorting,', '  const [size, setSize] = React.useState("medium")\n  const [card, setCard] = React.useState(false)\n  const [sorting,')
    .replace('<div className="w-full">', '<div className="w-full">\n      <TableDensity onChange={setSize} card={card} onCardChange={setCard} />')
    .replace('<Table>', '<Table data-size={size} data-appearance={card ? "card" : undefined}>')
    // Fluent uses the native table container for scrolling and the optional shadow.
    .replace('overflow-hidden rounded-md border', 'overflow-hidden rounded-md border in-[[data-skin=fluent]]:contents')
    .replace('flex items-center py-4', 'flex items-center max-sm:gap-2 py-4')
    .replace('flex items-center justify-end', 'flex flex-wrap items-center justify-end')
    .replace('flex-1 text-sm text-muted-foreground', 'flex-1 max-sm:basis-full text-sm text-muted-foreground')
    .replace('colSpan={columns.length}', 'colSpan={table.getVisibleLeafColumns().length}')
    .replace(/^( +)header: \(\{ column \}\) => \{$/m, '$&\n$1  const { Icon } = tableSort(column.getIsSorted())')
    .replace('<ArrowUpDown />', '<Icon />')
    .replace('<TableHead key={header.id}>', `<TableHead
                      key={header.id}
                      aria-sort={header.column.id === "email"
                        ? tableSort(header.column.getIsSorted()).ariaSort
                        : undefined}
                    >`);
}

await mkdir(output, { recursive: true });
for (const page of pages) {
  const docs = await readFile(path.join(source, "content/docs/components/base", `${page}.mdx`), "utf8");
  const names = [...docs.matchAll(/<ComponentPreview\b[^>]*\bname="([^"]+)"[^>]*\/>/g)].map(([, name]) => name);
  if (!names.length) throw new Error(`No ComponentPreview in ${page}`);

  const imports = [];
  const examples = [];
  for (const [index, name] of names.entries()) {
    const example = await readFile(path.join(source, "examples/base", `${name}.tsx`), "utf8");
    const code = page === "typography"
      ? example.replace(/<h2\b[^>]*>/g, (heading) => heading.replace("border-b ", ""))
      : page === "data-table"
        ? adaptDataTable(example)
        : example;
    const exported = code.match(/^export function (\w+)\(/m)?.[1];
    if (!exported) throw new Error(`No example export in ${name}`);
    const alias = `Preview${index + 1}`;
    const variant = name.slice(page.length + 1);
    const rtl = variant === "rtl";
    const label = rtl ? "RTL" : variant.replace(/(^|-)([a-z])/g, (_, separator, char) =>
      (separator ? " " : "") + char.toUpperCase());
    await writeFile(new URL(`${name}.tsx`, output), generated + adapt(code));
    imports.push(`import { ${exported} as ${alias} } from "@/demos/documented/${name}";`);
    examples.push([
      `      <Example title="${label}"${page === "data-table" && rtl ? ' className="[&>div]:grid-cols-1"' : ""}>`,
      rtl ? `        <DocumentedRtl><${alias} /></DocumentedRtl>` : `        <${alias} />`,
      "      </Example>",
    ].join("\n"));
  }
  const rtlImport = names.some((name) => name.endsWith("-rtl"))
    ? 'import { DocumentedRtl } from "@/demos/DocumentedRtl";\n'
    : "";
  await writeFile(new URL(`${page}-example.tsx`, upstream), `${generated}import { Example, ExampleWrapper } from "@/demos/example";
${rtlImport}${imports.join("\n")}

export default function DocumentedExamples() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
${examples.join("\n")}
    </ExampleWrapper>
  );
}
`);
}

const languageSelector = await readFile(path.join(source, "components/language-selector.tsx"), "utf8");
await writeFile(new URL("language-selector.tsx", output), generated + adapt(languageSelector));
await writeFile(new URL("catalog.generated.ts", output),
  generated + `export const documentedComponentNames = ${JSON.stringify(pages)} as const;\n`);
