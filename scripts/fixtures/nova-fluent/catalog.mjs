import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { componentNames } from "../../../playground/src/demos/catalog.generated.ts";
import manifest from "../../../playground/src/demos/registry-install.json" with { type: "json" };
import upstream from "../../../registry/upstream.json" with { type: "json" };

// import-examples.mjs snapshots registry:ui names, including the fileless Form.
export function verifyCatalog() {
  assert.equal(manifest.revision, upstream.commit, "Base Nova revision");
  assert.ok(componentNames.includes("form"), "Expected the Form catalog entry");
  const names = componentNames.filter(name => name !== "form");
  const directory = new URL("../../../playground/src/components/ui/", import.meta.url);
  const files = names.map(name => name + ".tsx").sort();
  assert.deepEqual(readdirSync(directory).sort(), files, "Installed Base Nova files");
  assert.deepEqual(Object.keys(manifest.hashes).sort(), files.map(file => "src/components/ui/" + file),
    "Base Nova manifest paths");
  for (const file of files) {
    const hash = createHash("sha256").update(readFileSync(new URL(file, directory))).digest("hex");
    assert.equal(hash, manifest.hashes["src/components/ui/" + file], file);
  }
  return names;
}

// Run this file directly to reconcile the pinned catalog with the public registry.
if (import.meta.main) {
  const names = verifyCatalog();
  const get = async name => {
    const response = await fetch(`https://ui.shadcn.com/r/styles/base-nova/${name}.json`);
    assert.ok(response.ok, `${response.url} returned ${response.status}`);
    return response.json();
  };
  const [{ items }, form] = await Promise.all([get("registry"), get("form")]);
  const ui = items.filter(item => item.type === "registry:ui");
  assert.deepEqual(ui.map(item => item.name).sort(), componentNames, "Live Base Nova catalog");
  assert.equal(form.name, "form");
  assert.equal(form.type, "registry:ui");
  for (const { name, files = [] } of [...ui, form]) {
    const expected = name === "form" ? [] : [{ path: `registry/base-nova/ui/${name}.tsx`, type: "registry:ui" }];
    assert.deepEqual(files, expected, `Live Base Nova files for ${name}`);
  }
  console.log(`Base Nova: ${ui.length} registry:ui entries, ${names.length} files verified at ${manifest.revision}`);
}
