import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");
const manifest = JSON.parse(await read("registry.json"));
async function built(name) {
  const path = `dist/registry/${name}.json`;
  try {
    return JSON.parse(await read(path));
  } catch (cause) {
    throw new Error(`Cannot read ${path}. Run pnpm build:registry.`, { cause });
  }
}
assert.deepEqual(manifest.items.map(item => item.name), ["fluent"]);
const [theme] = manifest.items;
assert.equal(theme.type, "registry:theme");
assert.ok(theme.css["@layer components"] && theme.css["@layer utilities"]);
assert.ok(!theme.cssVars && !theme.files.some(file => file.path.endsWith(".css")));
const stale = [];
const outputs = await readdir(new URL("dist/registry/", root));
assert.deepEqual(outputs.sort(), ["registry.json", ...manifest.items.map(item => item.name + ".json")].sort(),
  "Unexpected registry output. Check for missing or obsolete items in dist/registry.");


if (!isDeepStrictEqual(await built("registry"), manifest)) stale.push("registry.json");
for (const item of manifest.items) {
  const { $schema, files, ...metadata } = await built(item.name);
  const descriptors = files?.map(({ content, ...file }) => file);
  if ($schema !== "https://ui.shadcn.com/schema/registry-item.json" ||
      !isDeepStrictEqual({ ...metadata, files: descriptors }, item)) {
    stale.push(`${item.name}.json metadata`);
    continue;
  }
  for (const { path, content } of files) {
    if (content !== await read(path)) stale.push(`${item.name}.json → ${path}`);
  }
}
assert.ok(!stale.length, `Stale registry output. Run pnpm build:registry.\n${stale.join("\n")}`);
