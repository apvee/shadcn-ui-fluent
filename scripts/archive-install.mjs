import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, sep } from "node:path";

const json = async path => JSON.parse(await readFile(path, "utf8"));

// Keep fixture commands independent of pnpm's injected npm_config_* options.
export const offlineEnv = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_config_/i.test(key))),
  npm_config_offline: "true",
  npm_config_update_notifier: "false",
  COREPACK_ENABLE_NETWORK: "0",
};

function pnpm(args, options) {
  // Reuse the runner selected by the workspace, including Corepack installations.
  const runner = process.env.npm_execpath;
  if (runner && /pnpm\.[cm]?js$/.test(runner)) {
    execFileSync(process.execPath, [runner, ...args], options);
  } else {
    execFileSync("pnpm", args, options);
  }
}

export async function packArchive(root, dir) {
  const { version } = await json(join(root, "theme/package.json"));
  pnpm(["--dir", "theme", "pack", "--pack-destination", dir], { cwd: root });
  return join(dir, `apvee-shadcn-ui-fluent-${version}.tgz`);
}

export async function installArchive(root, dir, { archive, manager = "npm" } = {}) {
  archive ??= await packArchive(root, dir);
  const manifest = await json(join(root, "theme/package.json"));
  const registry = await json(join(root, "registry.json"));
  const files = registry.items.find(item => item.name === "theme").files;
  // Registry users get TS source. Package users get the same providers compiled to ESM.
  const providers = manifest.version === "0.9.0" ? [] :
    ["index", "FluentDocumentProvider", "FluentSectionProvider", "theme-mode"]
      .flatMap(name => [`dist/${name}.js`, `dist/${name}.d.ts`]);
  const expected = ["package.json", "README.md", ...providers,
    ...files.filter(({ path }) => !path.startsWith("theme/src/")).map(({ path }) => path.replace(/^theme\//, ""))];
  const entries = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split("\n");
  assert.equal(entries.length, 15 + providers.length);
  assert.deepEqual(entries.sort(), expected.map(file => "package/" + file).sort(), "Unexpected archive contents");

  const app = join(dir, "package.json");
  const env = offlineEnv;
  let installed = join(dir, "node_modules", "@apvee", "shadcn-ui-fluent");
  if (manager === "pnpm") {
    pnpm(["add", "--offline", "--ignore-scripts", "--store-dir", join(dir, "store"), archive], { cwd: dir, env });
    installed = await realpath(installed);
    assert.ok(installed.startsWith(join(dir, "node_modules", ".pnpm") + sep), "Expected an isolated pnpm install");
  } else {
    assert.equal(manager, "npm");
    execFileSync("npm", [
      "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--no-package-lock",
      "--cache", join(dir, "cache"), archive,
    ], { cwd: dir, env });
  }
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
