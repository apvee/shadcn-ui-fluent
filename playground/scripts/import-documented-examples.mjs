import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const pages = ["data-table", "date-picker", "typography"];
const generated = "// Imported from the pinned shadcn Base UI documentation.\n";

function adapt(code) {
  return code
    .replace(/@\/styles\/base-nova\/ui(?:-rtl)?\//g, "@/components/ui/")
    .replaceAll("@/components/language-selector", "@/demos/documented/language-selector");
}

export async function importDocumentedExamples(source, root, files, localPages) {
  const local = new Set(await readdir(path.join(root, "local/documented")));
  for (const page of pages) {
    const docs = await readFile(path.join(source, "content/docs/components/base", `${page}.mdx`), "utf8");
    const names = [...docs.matchAll(/<ComponentPreview\b[^>]*\bname="([^"]+)"[^>]*\/>/g)].map(([, name]) => name);
    if (!names.length) throw new Error(`No ComponentPreview in ${page}`);

    const imports = [];
    const examples = [];
    for (const [index, name] of names.entries()) {
      const isLocal = local.has(name + ".tsx");
      const dir = isLocal ? path.join(root, "local/documented") : path.join(source, "examples/base");
      const code = await readFile(path.join(dir, name + ".tsx"), "utf8");
      const exported = code.match(/^export function (\w+)\(/m)?.[1];
      if (!exported) throw new Error(`No example export in ${name}`);
      const alias = `Preview${index + 1}`;
      const variant = name.slice(page.length + 1);
      const rtl = variant === "rtl";
      const label = rtl ? "RTL" : variant.replace(/(^|-)([a-z])/g, (_, separator, char) =>
        (separator ? " " : "") + char.toUpperCase());
      if (!isLocal) files.set(`documented/${name}.tsx`, generated + adapt(code));
      const sourceFile = `${isLocal ? "local/" : ""}documented/${name}`;
      imports.push(`import { ${exported} as ${alias} } from "@/demos/${sourceFile}";`);
      examples.push([
        `      <Example title="${label}" source="${sourceFile}.tsx"${page === "data-table" && rtl ? ' className="[&>div]:grid-cols-1"' : ""}>`,
        rtl ? `        <DocumentedRtl><${alias} /></DocumentedRtl>` : `        <${alias} />`,
        "      </Example>",
      ].join("\n"));
    }
    if (localPages.has(page + "-example.tsx")) continue;
    const rtlImport = names.some((name) => name.endsWith("-rtl"))
      ? 'import { DocumentedRtl } from "@/demos/DocumentedRtl";\n'
      : "";
    files.set(`upstream/${page}-example.tsx`, `${generated}import { Example, ExampleWrapper } from "@/demos/example";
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
  files.set("documented/language-selector.tsx", generated + adapt(languageSelector));
  files.set("documented/catalog.generated.ts",
    generated + `export const documentedComponentNames = ${JSON.stringify(pages)} as const;\n`);
}
