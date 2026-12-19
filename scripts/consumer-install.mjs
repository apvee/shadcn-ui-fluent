import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const workspace = resolve(import.meta.dirname, "..");
const playground = join(workspace, "playground");
const require = createRequire(join(playground, "package.json"));

// Install into a disposable consumer so rebuilding never merges with stale
// rules, prompts about local edits, or writes into the stock UI directory.
export async function installTheme(root, css) {
  const config = structuredClone(require("./components.json"));
  config.tailwind.css = css;
  await writeFile(join(root, "components.json"), JSON.stringify(config));
  await writeFile(join(root, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }));
  await writeFile(join(root, "package.json"), JSON.stringify({ private: true, dependencies: require("./package.json").dependencies }));
  execFileSync(process.execPath, [
    "--import", join(workspace, "scripts/github-fixture.mjs"), join(workspace, "node_modules/shadcn/dist/index.js"),
    "add", "apvee/shadcn-ui-fluent/fluent#" + "a".repeat(40), "-y",
  ], { cwd: root, env: { ...process.env, npm_config_offline: "true" }, stdio: "pipe" });
}

export async function installedCss(source) {
  const root = await mkdtemp(join(tmpdir(), "nova-css-"));
  try {
    await writeFile(join(root, "index.css"), source);
    await installTheme(root, "index.css");
    return await readFile(join(root, "index.css"), "utf8");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const source = await readFile(join(playground, "src/index.css"), "utf8");
  await mkdir(join(playground, ".cache"), { recursive: true });
  await writeFile(join(playground, ".cache/index.css"), await installedCss(source));
}
