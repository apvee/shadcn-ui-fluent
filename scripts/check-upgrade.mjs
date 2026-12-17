import { readFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const root = new URL("../", import.meta.url);
const registry = JSON.parse(await readFile(new URL("registry.json", root), "utf8"));
const { files } = registry.items.find(item => item.name === "theme");

if (process.argv.length !== 3 || !process.argv[2]) {
  console.error("Usage: node scripts/check-upgrade.mjs <installed styles/shadcn-ui-fluent directory>");
  process.exitCode = 2;
} else {
  const directory = resolve(process.argv[2]);
  const differences = [];
  for (const { path, target } of files) {
    const name = basename(target);
    const expected = await readFile(new URL(path, root));
    try {
      const actual = await readFile(join(directory, name));
      if (!expected.equals(actual)) differences.push(`Different: ${name}`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      differences.push(`Missing: ${name}`);
    }
  }
  if (differences.length) {
    console.error(`Review ${directory} before replacing any local changes.\n${differences.join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log(`All ${files.length} managed files match this checkout. Check the app import and inline aliases separately.`);
  }
}
