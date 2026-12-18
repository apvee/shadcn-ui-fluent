import postcss from "postcss";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { addRegistry, routes, verifyAliases, withInstalledTheme, workspace } from "./consumer-install.mjs";
import { compileConsumer, prepareApp, sha256 } from "./consumer-build.mjs";

async function formattedReinstall(app) {
  await prepareApp(app);
  const read = () => readFile(app.entry, "utf8");
  const assetHash = async () => sha256((await compileConsumer(app, "two")).css);
  const clean = await read();
  const hash = await assetHash();

  // An unrelated first block changes the CLI's merge destination.
  const shifted = clean.replace("@theme inline", "@theme inline { --color-extra: red; }\n@theme inline");
  await writeFile(app.entry, shifted);
  addRegistry(app, workspace);
  assert.equal((await read()).match(/--color-primary\s*:/g)?.length, 2);

  const path = relative(dirname(app.entry), app.resolvedTheme).replaceAll("\\", "/");
  const canonical = `@import "${path}";`;
  const quoted = `@import '${path}';`;
  await writeFile(app.entry, clean.replace(canonical, quoted));
  addRegistry(app, workspace);
  const duplicate = await read();
  assert.ok(duplicate.includes(quoted) && duplicate.includes(canonical));
  assert.notEqual(await assetHash(), hash);

  // Keep the CLI's double-quoted import and remove only the formatted copy.
  await writeFile(app.entry, duplicate.replace(quoted + "\n", ""));
  addRegistry(app, workspace);
  assert.equal(await assetHash(), hash);
  assert.equal(await read(), clean);
  await verifyAliases(app);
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
        // The runtime boundary defines the same property. Mutate only the compile-time alias.
        const tree = postcss.parse(css);
        let removed = 0;
        tree.walkAtRules("theme", rule => {
          if (rule.params === "inline") rule.walkDecls("--color-primary", decl => {
            removed++;
            decl.remove();
          });
        });
        assert.equal(removed, 1);
        await writeFile(file, tree.toString());
        await assert.rejects(verifyAliases(app), /color-primary/);
      });
    });
  }
}
