import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { addRegistry, routes, verifyAliases, withInstalledTheme, workspace } from "./consumer-install.mjs";
import { compileConsumer, prepareApp, sha256 } from "./consumer-build.mjs";

async function formattedReinstall(app) {
  const check = (...args) => spawnSync(process.execPath, [
    join(workspace, "scripts/check-upgrade.mjs"), "--app", app.root, ...args,
  ], { encoding: "utf8" });
  const read = () => readFile(app.entry, "utf8");
  const clean = await read();
  // An unrelated first block changes the CLI's merge destination.
  const shifted = clean.replace("@theme inline", "@theme inline { --color-local: red; }\n@theme inline");
  await writeFile(app.entry, shifted);
  const conflict = check("--fix-import");
  assert.equal(conflict.status, 1, conflict.stderr);
  assert.match(conflict.stderr, /first top-level/);
  assert.equal(await read(), shifted);
  addRegistry(app, workspace);
  assert.equal((await read()).match(/--color-primary\s*:/g)?.length, 2);
  assert.equal(check().status, 1);

  const path = relative(dirname(app.entry), app.resolvedTheme).replaceAll("\\", "/");
  const formatted = clean.replace(`@import "${path}";`, `@import '${path}';`);
  assert.notEqual(formatted, clean);
  await writeFile(app.entry, formatted);
  addRegistry(app, workspace);
  const duplicate = await read();
  assert.equal(duplicate.split(path).length - 1, 2);
  const rejected = check();
  assert.equal(rejected.status, 1, rejected.stderr);
  assert.match(rejected.stderr, /--fix-import/);
  assert.equal(await read(), duplicate);
  const repaired = check("--fix-import");
  assert.equal(repaired.status, 0, repaired.stderr);
  const recovered = await read();
  assert.equal(recovered, clean);

  await writeFile(app.entry, formatted);
  const warning = check();
  assert.equal(warning.status, 1, warning.stderr);
  assert.match(warning.stderr, /--fix-import/);
  assert.equal(await read(), formatted);
  const preflight = check("--fix-import");
  assert.equal(preflight.status, 0, preflight.stderr);
  addRegistry(app, workspace);
  assert.equal(await read(), clean);
  assert.equal(check().status, 0);
  await verifyAliases(app);

  await prepareApp(app);
  const entry = await read();
  async function asset(source) {
    await writeFile(app.entry, entry.replace(clean, source));
    return sha256((await compileConsumer(app, "two")).css);
  }
  const hash = await asset(clean);
  assert.notEqual(await asset(duplicate), hash);
  assert.equal(await asset(recovered), hash);
}

for (const route of routes) {
  if (route !== "archive") {
    test(`formatted reinstall of the built registry into ${route} recovers the clean asset`, async () => {
      await withInstalledTheme(route, "fresh", formattedReinstall, { built: true });
    });
  }
  for (const origin of ["fresh", "v0.9.0"]) {
    test(`${route} from ${origin} has one effective set of aliases after repeated installation`, async () => {
      await withInstalledTheme(route, origin, async app => {
        await verifyAliases(app);
        const source = await readFile(app.entry, "utf8");
        await writeFile(app.entry, source + "\n@theme inline { --color-primary: #abcdef; }\n");
        await assert.rejects(verifyAliases(app), /color-primary/);
        await writeFile(app.entry, source + "\n@theme inline { --color-*: initial; }\n");
        await assert.rejects(verifyAliases(app), /Managed namespace reset/);
        await writeFile(app.entry, source);
        const file = route === "archive" ? join(dirname(app.resolvedTheme), "fluent.generated.css") : app.entry;
        const css = await readFile(file, "utf8");
        await writeFile(file, css.replace(/--color-primary:\s*var\(--primary\);/, ""));
        await assert.rejects(verifyAliases(app), /color-primary/);
      });
    });
  }
}
