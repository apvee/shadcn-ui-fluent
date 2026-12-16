import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, posix } from "node:path";
import ts from "typescript";

export function verifyRevision(checkout, revision) {
  const git = (...args) => execFileSync("git", args, { cwd: checkout, encoding: "utf8" }).trim();
  const head = git("rev-parse", "HEAD");
  if (head !== revision) throw new Error("Expected shadcn at " + revision);
  // The registry build itself writes generated files elsewhere in apps/v4.
  const changes = git("status", "--porcelain", "--untracked-files=all", "--",
    "apps/v4/content/docs/components/base", "apps/v4/examples/base",
    "apps/v4/registry/bases/base/blocks/preview/cards", "apps/v4/hooks/use-media-query.tsx",
    "apps/v4/components/language-selector.tsx", "apps/v4/components/message-animated.tsx",
    "apps/v4/components/message-parts.tsx", "apps/v4/lib/ai.ts", "apps/v4/lib/message-animations.ts");
  if (changes) throw new Error("Modified shadcn sources at " + revision + ":\n" + changes);
}

// The JSON directory can come from a different checkout. Pin the actual inputs,
// excluding unrelated blocks and formatting of the JSON envelope.
export async function readRegistry(root, expectedDigest) {
  const { items } = JSON.parse(await readFile(join(root, "registry.json"), "utf8"));
  const components = items.filter(item => item.type === "registry:ui").map(item => item.name).sort();
  const names = items.filter(item => item.type === "registry:example" || item.name === "example")
    .map(item => item.name).sort();
  const examples = new Map();
  for (const name of names) {
    if (!/^[a-z0-9-]+$/.test(name) || examples.has(name)) throw new Error("Invalid example: " + name);
    const file = join(root, name + ".json");
    const item = JSON.parse(await readFile(file, "utf8"));
    const source = item.files?.[0];
    if (item.name !== name || !source?.path?.startsWith("registry/base-nova/") || !source.content) {
      throw new Error("Invalid Base Nova source: " + file);
    }
    examples.set(name, source.content);
  }
  const digest = createHash("sha256").update(JSON.stringify([components, ...examples])).digest("hex");
  if (digest !== expectedDigest) throw new Error("Unexpected Base Nova digest for " + root + ": " + digest);
  return { components, examples };
}

// Only inspect the adapted sources in this batch. The installed UI and local
// overrides never enter the language service.
function removeUnusedImports(files) {
  const service = ts.createLanguageService({
    getCompilationSettings: () => ({ jsx: ts.JsxEmit.ReactJSX, noLib: true, noResolve: true, types: [] }),
    getCurrentDirectory: () => "",
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    getScriptFileNames: () => [...files.keys()],
    getScriptVersion: () => "1",
    getScriptSnapshot: file => files.has(file) ? ts.ScriptSnapshot.fromString(files.get(file)) : undefined,
    fileExists: file => files.has(file),
    readFile: file => files.get(file),
  });
  const cleaned = new Map(files);
  const format = { ...ts.getDefaultFormatCodeSettings("\n"), indentSize: 2 };
  try {
    for (const [fileName, source] of files) {
      const edits = service.organizeImports({ type: "file", fileName, mode: ts.OrganizeImportsMode.RemoveUnused }, format, {});
      if (!edits.length) continue;
      let code = source;
      // Apply from the end so earlier offsets still refer to the original source.
      for (const { span, newText } of edits[0].textChanges.toReversed()) {
        code = code.slice(0, span.start) + newText + code.slice(span.start + span.length);
      }
      cleaned.set(fileName, code);
    }
    return cleaned;
  } finally {
    service.dispose();
  }
}

// Collect outputs in memory. Validate the whole batch before writing any file.
export async function updateDemos(root, files) {
  const directories = ["upstream", "documented", "preview/cards", "audit-upstream", "audit-upstream/support"];
  const shared = ["mock-ai.ts", "message-parts.tsx", "catalog.generated.ts"];
  for (const file of files.keys()) {
    if (shared.includes(file)) continue;
    if (!directories.includes(posix.dirname(file)) || !/^[a-z0-9.-]+\.tsx?$/.test(posix.basename(file))) {
      throw new Error("Not an imported destination: " + file);
    }
  }

  const stale = [];
  for (const dir of directories) {
    const entries = await readdir(join(root, dir), { withFileTypes: true }).catch(error => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    for (const entry of entries) {
      const file = posix.join(dir, entry.name);
      if (entry.isFile() && /\.tsx?$/.test(entry.name) && !files.has(file)) stale.push(file);
    }
  }
  if (stale.length) {
    throw new Error("Review and move or remove obsolete imports before retrying:\n" + stale.sort().join("\n"));
  }

  const cleaned = removeUnusedImports(files);
  const icons = new Set();
  function collect(code) {
    for (const [, icon] of code.matchAll(/lucide="([A-Za-z0-9]+)"/g)) icons.add(icon);
  }
  for (const content of cleaned.values()) collect(content);
  for (const file of await readdir(join(root, "local"), { recursive: true })) {
    if (file.endsWith(".tsx")) collect(await readFile(join(root, "local", file), "utf8"));
  }
  const list = [...icons].sort().map(icon => "  " + icon).join(",\n");
  for (const [file, content] of cleaned) {
    const dest = join(root, file);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, content);
  }
  await writeFile(join(root, "icons.generated.ts"),
    `import {\n${list}\n} from "lucide-react";\n\nexport const demoIcons = {\n${list}\n};\n`);
}
