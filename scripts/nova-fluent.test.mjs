import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";
import { verifyCatalog } from "./fixtures/nova-fluent/catalog.mjs";
import { measure } from "./fixtures/nova-fluent/measure.mjs";
import { compareOverrides } from "./fixtures/nova-fluent/overrides.mjs";
import { compareViews } from "./fixtures/nova-fluent/visual.mjs";

test("compare the installed theme with Base Nova and main 3687075", async () => {
  const names = verifyCatalog();
  const versions = { node: process.version };
  for (const name of ["tailwindcss", "vite", "playwright", "@base-ui/react", "react", "shadcn", "@fluentui/react-components"]) {
    versions[name] = JSON.parse(await readFile(`playground/node_modules/${name}/package.json`, "utf8")).version;
  }
  const directory = resolve("dist/validation/nova-fluent");
  await mkdir(directory, { recursive: true });
  const scans = await measure(directory, names);
  for (const [name, { nova, main, fluent }] of Object.entries(scans)) {
    assert.ok(nova.gzip < fluent.gzip && fluent.gzip < main.gzip, name);
  }
  const visual = await compareViews(directory);
  const overrides = await compareOverrides(directory);
  await writeFile(resolve(directory, "comparison.json"), JSON.stringify({
    versions, scans, overrides, ...visual,
  }, null, 2) + "\n");
});
