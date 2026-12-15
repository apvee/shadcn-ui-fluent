import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readRegistry, updateDemos, verifyRevision } from "./import-sources.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "playground-import-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "local"));
  await writeFile(join(root, "local/sidebar.tsx"), '<IconPlaceholder lucide="PanelLeftIcon" />');
  return root;
}

test("a mismatched checkout cannot be labelled with the pinned revision", () => {
  assert.throws(() => verifyRevision(new URL("..", import.meta.url), "wrong-revision"), /Expected shadcn/);
});

test("incomplete or modified Base Nova sources fail before publication", async t => {
  const root = await fixture(t);
  await writeFile(join(root, "registry.json"), JSON.stringify({ items: [{ name: "example" }] }));
  await assert.rejects(readRegistry(root, "invalid"), /example.json/);
  await writeFile(join(root, "example.json"), JSON.stringify({
    name: "example", files: [{ path: "registry/base-nova/components/example.tsx", content: "changed" }],
  }));
  await assert.rejects(readRegistry(root, "invalid"), /digest/);
});

test("a local destination cancels the entire update, including earlier entries", async t => {
  const root = await fixture(t);
  await writeFile(join(root, "example.tsx"), "original");
  await assert.rejects(updateDemos(root, new Map([
    ["example.tsx", "changed"], ["local/sidebar.tsx", "replacement"],
  ])), /local\/sidebar/);
  assert.equal(await readFile(join(root, "example.tsx"), "utf8"), "original");
});

test("a second import preserves local files and includes local and imported icons", async t => {
  const root = await fixture(t);
  const files = new Map([["example.tsx", '<IconPlaceholder lucide="CopyIcon" />']]);
  await updateDemos(root, files);
  const icons = await readFile(join(root, "icons.generated.ts"), "utf8");
  assert.match(icons, /PanelLeftIcon/);
  assert.match(icons, /CopyIcon/);
  await updateDemos(root, files);
  assert.equal(await readFile(join(root, "icons.generated.ts"), "utf8"), icons);
  assert.equal(await readFile(join(root, "local/sidebar.tsx"), "utf8"), '<IconPlaceholder lucide="PanelLeftIcon" />');
});
