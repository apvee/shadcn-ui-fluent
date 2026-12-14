import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const [registry, checkout] = process.argv.slice(2);
if (!registry || !checkout) {
  throw new Error("Usage: node scripts/import-examples.mjs <base-nova endpoints> <shadcn checkout>");
}

const output = new URL("../src/demos/", import.meta.url);
const items = new Map();
for (const name of (await readdir(registry)).filter((file) => file.endsWith(".json"))) {
  const item = JSON.parse(await readFile(path.join(registry, name), "utf8"));
  items.set(item.name, item);
}

const icons = new Set();
async function save(file, content) {
  const destination = new URL(file, output);
  await mkdir(new URL("./", destination), { recursive: true });
  await writeFile(destination, content);
}

function adapt(content) {
  for (const [, icon] of content.matchAll(/lucide="([A-Za-z0-9]+)"/g)) icons.add(icon);
  return content
    .replace(/@\/registry\/(?:base-nova|bases\/base)\/ui\//g, "@/components/ui/")
    .replace(/@\/registry\/(?:base-nova|bases\/base)\/hooks\//g, "@/hooks/")
    .replace(/@\/registry\/(?:base-nova|bases\/base)\/components\/example/g, "@/demos/example")
    .replace(/@\/registry\/(?:base-nova|bases\/base)\/blocks\/preview\/cards\//g, "@/demos/preview/cards/")
    .replaceAll("@/app/(create)/components/icon-placeholder", "@/demos/icon-placeholder")
    .replaceAll('"@/lib/ai"', '"@/demos/mock-ai"')
    .replaceAll('"@/components/message-parts"', '"@/demos/message-parts"')
    .replaceAll('"/avatars/shadcn.jpg"', 'import.meta.env.BASE_URL + "avatars/shadcn.jpg"')
    .replaceAll('date.toLocaleString("default", { month: "long" })', 'date.toLocaleString("en-US", { month: "long" })')
    .replaceAll('"next/image"', '"@/demos/image"')
    .replaceAll('"@/app/(app)/create/lib/search-params"', '"@/demos/preview/parameters"')
    .replaceAll('"next/link"', '"@/demos/link"');
}

// Adapt only the long dialog. Keep the upstream groups and items intact.
function withCommandScrollArea(source) {
  const marker = "function CommandManyItems()";
  const start = source.indexOf(marker);
  if (start < 0) throw new Error("Missing CommandManyItems example");
  const demo = source.slice(start)
    .replace(/<CommandInput (placeholder="[^"]+") \/>\s*<CommandList>/, "<CommandResults $1>")
    .replace("</CommandList>", "</CommandResults>");
  if (!demo.includes("<CommandResults ")) throw new Error("Missing CommandManyItems list");
  return source.slice(0, start).replace('import * as React from "react"',
    'import * as React from "react"\nimport { CommandResults } from "@/demos/CommandResults"') + demo;
}

// Only the seven validation messages use FieldError. Keep ordinary hints as descriptions.
function withFieldErrors(source) {
  const validation = /<FieldDescription>\s*(This [^<]+ validation errors\.)\s*<\/FieldDescription>/;
  const demo = source.replace("  FieldDescription,\n", "  FieldDescription,\n  FieldError,\n")
    .replace(/<Field data-invalid[^>]*>[\s\S]*?<\/Field>/g, (field) => {
      if (!validation.test(field)) return field;
      const id = field.match(/\bid="([^"]+-invalid)"/)?.[1];
      if (!id) throw new Error("Missing invalid Field control id");
      const error = `${id}-error`;
      return field
        .replace(`id="${id}"`, `id="${id}" aria-describedby="${error}"${id === "otp-invalid" ? " aria-invalid" : ""}`)
        .replace(validation, `<FieldError id="${error}">$1</FieldError>`);
    });
  if (demo.match(/<FieldError id=/g)?.length !== 7) throw new Error("Review upstream Field validation examples");
  return demo;
}

function withIndeterminateProgress(source) {
  const reactImport = 'import * as React from "react"';
  const marker = "      <ProgressValues />";
  if (!source.includes(reactImport) || !source.includes(marker) || source.includes('title="Indeterminate"')) {
    throw new Error("Review the upstream Progress examples before adding the indeterminate demo");
  }
  return source.replace(reactImport, `${reactImport}\nimport "./progress-example.css"`)
    .replace(marker, `${marker}
      <Example title="Indeterminate">
        <Progress value={null} className="w-full">
          <ProgressLabel>Upload in progress</ProgressLabel>
        </Progress>
      </Example>`);
}

const components = Array.from(items.values())
  .filter(({ type }) => type === "registry:ui")
  .map(({ name }) => name).sort();

const examples = components.map((name) => `${name}-example`)
  // The Playground owns its Toast route, including placement and progress previews.
  .filter((name) => name !== "toast-example" && items.has(name));
examples.push("sidebar-floating-example", "sidebar-icon-example", "sidebar-inset-example");
for (const name of examples) {
  let source = adapt(items.get(name).files[0].content);
  if (name === "command-example") source = withCommandScrollArea(source);
  if (name === "field-example") source = withFieldErrors(source);
  if (name === "progress-example") source = withIndeterminateProgress(source);
  await save(`upstream/${name}.tsx`, source);
}
await save("example.tsx", adapt(items.get("example").files[0].content));
await save("mock-ai.ts", await readFile(path.join(checkout, "apps/v4/lib/ai.ts"), "utf8"));
await save("message-parts.tsx", await readFile(path.join(checkout, "apps/v4/components/message-parts.tsx"), "utf8"));


const cards = path.join(checkout, "apps/v4/registry/bases/base/blocks/preview/cards");
for (const name of await readdir(cards)) {
  if (name.endsWith(".tsx") && !["style-overview.tsx", "typography-specimen.tsx", "icon-preview-grid.tsx"].includes(name)) await save(`preview/cards/${name}`, adapt(await readFile(path.join(cards, name), "utf8")));
}

const iconNames = [...icons].sort();
await save("icons.generated.ts", `import {\n  ${iconNames.join(",\n  ")}\n} from "lucide-react";\n\nexport const demoIcons = {\n  ${iconNames.join(",\n  ")}\n};\n`);
await save("catalog.generated.ts", `export const componentNames = ${JSON.stringify(components, null, 2)} as const;\n`);

