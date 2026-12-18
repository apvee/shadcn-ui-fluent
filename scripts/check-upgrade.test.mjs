import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const registry = JSON.parse(await readFile(join(root, "registry.json"), "utf8"));
const { files, cssVars: { theme } } = registry.items.find(item => item.name === "theme");
const check = (...args) => spawnSync(process.execPath, [
  join(root, "scripts/check-upgrade.mjs"), ...args,
], { encoding: "utf8" });

test("upgrade checks use the configured components alias and preserve local changes", async t => {
  const app = await mkdtemp(join(tmpdir(), "fluent-upgrade-"));
  t.after(() => rm(app, { recursive: true, force: true }));
  const styles = join(app, "styles/shadcn-ui-fluent");
  const providers = join(app, "client/widgets/fluent");
  await mkdir(styles, { recursive: true });
  await mkdir(providers, { recursive: true });
  for (const { path } of files) {
    const dir = path.startsWith("theme/src/") ? providers : styles;
    await copyFile(join(root, path), join(dir, basename(path)));
  }
  await writeFile(join(app, "package.json"), '{"private":true}');
  await writeFile(join(app, "tsconfig.base.json"), JSON.stringify({
    compilerOptions: { paths: { "$app/*": ["./client/*"] } },
  }));
  await writeFile(join(app, "tsconfig.json"), '{"extends":"./tsconfig.base.json"}');
  await writeFile(join(app, "components.json"), JSON.stringify({
    style: "base-nova", rsc: false, tsx: true,
    tailwind: { config: "", css: "index.css", baseColor: "neutral", cssVariables: true },
    aliases: { components: "$app/widgets", utils: "$app/lib/utils" },
  }));
  const entry = join(app, "index.css");
  const css = `@import "tailwindcss";
@import "./styles/shadcn-ui-fluent/tailwind.css";
@theme inline {
${Object.entries(theme).map(([name, value]) => `  --${name}: ${value};`).join("\n")}
}`;
  await writeFile(entry, css);
  const clean = check("--app", app);
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.stdout, /16 managed files/);

  const formatted = css.replaceAll('"', "'");
  await writeFile(entry, formatted);
  const legacy = join(styles, "theme-mode.ts");
  await writeFile(legacy, "// Local changes");
  const orphan = check("--app", app, "--fix-import");
  assert.equal(orphan.status, 1);
  assert.match(orphan.stderr, /Legacy: theme-mode\.ts/);
  assert.match(orphan.stderr, /update imports/i);
  assert.equal(await readFile(legacy, "utf8"), "// Local changes");
  assert.equal(await readFile(entry, "utf8"), formatted);

  await rm(join(providers, "theme-mode.ts"));
  await writeFile(join(providers, "FluentDocumentProvider.tsx"), "// Changed");
  const stale = check("--app", app, "--fix-import");
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /Missing: theme-mode\.ts/);
  assert.match(stale.stderr, /Different: FluentDocumentProvider\.tsx/);
  assert.match(stale.stderr, /Legacy: theme-mode\.ts/);
  await rm(legacy);
  await copyFile(join(root, "theme/src/FluentDocumentProvider.tsx"), join(providers, "FluentDocumentProvider.tsx"));
  const missing = check("--app", app, "--fix-import");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Missing: theme-mode\.ts/);
  assert.equal(await readFile(entry, "utf8"), formatted);

  const partial = check(styles);
  assert.equal(partial.status, 0, partial.stderr);
  assert.match(partial.stdout, /13 .*CSS.*license/i);
  assert.match(partial.stdout, /--app .*provider/i);
});
