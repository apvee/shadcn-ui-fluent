import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const json = async path => JSON.parse(await readFile(path, "utf8"));
export async function installArchive(root, dir) {
  const manifest = await json(join(root, "theme/package.json"));
  const registry = await json(join(root, "registry.json"));
  const files = registry.items.find(item => item.name === "theme").files;
  const expected = ["package.json", "README.md", ...files.map(({ path }) => path.replace(/^theme\//, ""))];
  // Reuse the runner selected by the workspace, including Corepack installations.
  const runner = process.env.npm_execpath;
  const args = ["--dir", "theme", "pack", "--pack-destination", dir];
  if (runner && /\.[cm]?js$/.test(runner)) {
    execFileSync(process.execPath, [runner, ...args], { cwd: root });
  } else {
    execFileSync("pnpm", args, { cwd: root });
  }
  const archive = join(dir, `apvee-shadcn-ui-fluent-${manifest.version}.tgz`);
  const entries = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split("\n");
  assert.equal(entries.length, 15);
  assert.deepEqual(entries.sort(), expected.map(file => "package/" + file).sort(), "Unexpected archive contents");

  const app = join(dir, "package.json");
  // Keep the consumer independent of pnpm's injected npm_config_* options and user cache.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^npm_config_/i.test(name)));
  execFileSync("npm", [
    "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock",
    "--cache", join(dir, "cache"), archive,
  ], { cwd: dir, env });
  const installed = join(dir, "node_modules", "@apvee", "shadcn-ui-fluent");
  const resolved = await realpath(createRequire(app).resolve("@apvee/shadcn-ui-fluent/tailwind.css"));
  assert.equal(resolved, join(installed, "css/tailwind.css"));
  assert.deepEqual(await json(join(installed, "package.json")), manifest);
  for (const file of expected) {
    if (file === "package.json") continue;
    const source = await readFile(join(root, "theme", file));
    const actual = await readFile(join(installed, file));
    assert.ok(actual.equals(source), `Installed file differs from source: ${file}`);
  }
  return resolved;
}
