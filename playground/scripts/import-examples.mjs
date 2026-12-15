import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { importAuditExamples } from "./import-audit-examples.mjs";
import { importDocumentedExamples } from "./import-documented-examples.mjs";
import { readRegistry, updateDemos, verifyRevision } from "./import-sources.mjs";

const [registry, checkout] = process.argv.slice(2);
if (!registry || !checkout) throw new Error("Usage: pnpm import:examples <base-nova JSON directory> <shadcn checkout>");

const root = join(import.meta.dirname, "../src/demos");
const source = join(checkout, "apps/v4");
const pin = JSON.parse(await readFile(join(root, "registry-install.json"), "utf8"));
const upstream = JSON.parse(await readFile(join(root, "../../../registry/upstream.json"), "utf8"));
if (upstream.commit !== pin.revision) throw new Error("Playground and registry revisions disagree");
verifyRevision(checkout, pin.revision);
const { components, examples } = await readRegistry(registry, pin.examplesSha256);
const files = new Map();

function adapt(content) {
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

const local = new Set(await readdir(join(root, "local/pages")));
for (const name of components) {
  const example = name + "-example";
  if (["form", "direction", "sidebar", "toast"].includes(name) || local.has(example + ".tsx")) continue;
  if (!examples.has(example)) throw new Error("Missing " + example + ".json");
  files.set("upstream/" + example + ".tsx", adapt(examples.get(example)));
}
files.set("catalog.generated.ts", `export const componentNames = ${JSON.stringify(components, null, 2)} as const;\n`);
files.set("example.tsx", adapt(examples.get("example")));
files.set("mock-ai.ts", await readFile(join(source, "lib/ai.ts"), "utf8"));
files.set("message-parts.tsx", await readFile(join(source, "components/message-parts.tsx"), "utf8"));

// Gallery imports are the selection. A new upstream card should not become an orphan.
const gallery = await readFile(join(root, "preview/Gallery.tsx"), "utf8");
for (const [, name] of gallery.matchAll(/from ["']\.\/cards\/([a-z0-9-]+)["']/g)) {
  const card = join(source, "registry/bases/base/blocks/preview/cards", name + ".tsx");
  files.set("preview/cards/" + name + ".tsx", adapt(await readFile(card, "utf8")));
}

await importAuditExamples(source, root, files, pin.revision);
await importDocumentedExamples(source, root, files);
await updateDemos(root, files);
