import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const checkout = process.argv[2];
if (!checkout) throw new Error("Usage: node scripts/import-audit-examples.mjs <pinned shadcn checkout>");

const source = path.join(checkout, "apps/v4");
const target = new URL("../src/demos/audit-upstream/", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("manifest.json", target), "utf8"));
const { revision: pin } = JSON.parse(await readFile(new URL("../src/demos/registry-install.json", import.meta.url), "utf8"));
const provenance = (file) => '// Imported from shadcn/ui ' + pin + ' (apps/v4/' + file + ').\n';

function adapt(code) {
  return code
    .replace(/@\/styles\/(?:base|radix)-[\w-]+\/ui(?:-rtl)?\//g, "@/components/ui/")
    .replaceAll("@/components/language-selector", "@/demos/documented/language-selector")
    .replaceAll("@/components/message-animated", "@/demos/audit-upstream/support/message-animated")
    .replaceAll("@/lib/message-animations", "@/demos/audit-upstream/support/message-animations")
    .replaceAll("@/hooks/use-media-query", "@/demos/audit-upstream/support/use-media-query")
    .replaceAll("@/lib/ai", "@/demos/mock-ai")
    .replaceAll("@/registry/icons/__lucide__", "lucide-react")
    .replaceAll('"/avatars/shadcn.jpg"', 'import.meta.env.BASE_URL + "avatars/shadcn.jpg"')
    .replaceAll('"next/image"', '"@/demos/image"')
    .replaceAll('"next/link"', '"@/demos/link"')
    .replaceAll('"react-day-picker/persian"', '"@daypicker/persian"')
    .replace('import { IconFolderCode } from "@tabler/icons-react"', 'import { FolderCodeIcon as IconFolderCode } from "lucide-react"')
    .replace('import { IconPlus } from "@tabler/icons-react"', 'import { PlusIcon as IconPlus } from "lucide-react"')
    .replace('import { Vazirmatn } from "next/font/google"\n', "")
    .replace('const vazirmatn = Vazirmatn({ subsets: ["arabic"] })\n\n', "")
    .replace('<div className={vazirmatn.className}>', '<div dir="rtl" lang="fa">');
}

function defaultExport(code, file) {
  const ast = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hasModifier = (statement, kind) => ts.canHaveModifiers(statement)
    && ts.getModifiers(statement)?.some(modifier => modifier.kind === kind);
  if (ast.statements.some(statement => ts.isExportAssignment(statement)
      || hasModifier(statement, ts.SyntaxKind.DefaultKeyword))) return code;

  const exports = ast.statements.filter(statement =>
    ts.isFunctionDeclaration(statement) && hasModifier(statement, ts.SyntaxKind.ExportKeyword) && statement.name
  );
  if (exports.length !== 1) throw new Error("Expected one example component in " + file);
  return code + '\nexport default ' + exports[0].name.text + '\n';
}

await mkdir(new URL("support/", target), { recursive: true });
for (const name of new Set(Object.values(manifest).flat())) {
  const file = 'examples/base/' + name + '.tsx';
  let code = adapt(await readFile(path.join(source, file), "utf8"));
  if (name === "dialog-rtl" || name === "radio-group-choice-card") {
    // Both official previews reuse IDs that the existing playground demo already has.
    code = code.replace(/\b(id|htmlFor)="([^"]+)"/g, (_, prop, id) => prop + '="' + name + '-' + id + '"');
  }
  await writeFile(new URL(name + '.tsx', target), provenance(file) + defaultExport(code, file));
}

for (const file of ["components/message-animated.tsx", "lib/message-animations.ts", "hooks/use-media-query.tsx"]) {
  const code = await readFile(path.join(source, file), "utf8");
  await writeFile(new URL("support/" + path.basename(file), target), provenance(file) + adapt(code));
}
