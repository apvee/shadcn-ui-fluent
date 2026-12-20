import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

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
    .replace('import { IconPlus } from "@tabler/icons-react"', 'import { PlusIcon as IconPlus } from "lucide-react"');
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

export async function importAuditExamples(source, root, files, revision) {
  const manifest = JSON.parse(await readFile(path.join(root, "audit-upstream/manifest.json"), "utf8"));
  const local = new Set(await readdir(path.join(root, "local/previews")));
  const provenance = file => `// Imported from shadcn/ui ${revision} (apps/v4/${file}).\n`;

  for (const name of new Set(Object.values(manifest).flat())) {
    if (local.has(name + ".tsx")) continue;
    const file = "examples/base/" + name + ".tsx";
    const code = adapt(await readFile(path.join(source, file), "utf8"));
    files.set("audit-upstream/" + name + ".tsx", provenance(file) + defaultExport(code, file));
  }

  for (const file of ["components/message-animated.tsx", "lib/message-animations.ts", "hooks/use-media-query.tsx"]) {
    const code = await readFile(path.join(source, file), "utf8");
    files.set("audit-upstream/support/" + path.basename(file), provenance(file) + adapt(code));
  }
}
