import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { importDocumentedExamples } from "../../scripts/import/import-documented-examples.mjs";
import { readRegistry, updateDemos, verifyRevision } from "../../scripts/import/import-sources.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "playground-import-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "local"));
  await writeFile(join(root, "local/sidebar.tsx"), '<IconPlaceholder lucide="PanelLeftIcon" />');
  return root;
}

test("the pinned revision must match the checkout and its imported sources", async t => {
  const root = await fixture(t);
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const source = "apps/v4/lib/ai.ts";
  await mkdir(join(root, "apps/v4/lib"), { recursive: true });
  await writeFile(join(root, source), "original");
  git("init", "-q");
  git("add", source);
  git("-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-qm", "fixture", "--no-gpg-sign");
  const head = git("rev-parse", "HEAD");
  assert.throws(() => verifyRevision(root, "wrong-revision"), /Expected shadcn/);
  verifyRevision(root, head);
  await writeFile(join(root, source), "modified");
  assert.throws(() => verifyRevision(root, head), /ai\.ts/);
  git("add", source);
  assert.throws(() => verifyRevision(root, head), /ai\.ts/);
});

test("a custom documentation page keeps its official previews without a duplicate main demo", async t => {
  const root = await fixture(t);
  for (const dir of ["local/documented", "content/docs/components/base", "examples/base", "components"]) {
    await mkdir(join(root, dir), { recursive: true });
  }
  await writeFile(join(root, "components/language-selector.tsx"), "export {}");
  for (const page of ["data-table", "date-picker", "typography"]) {
    await writeFile(join(root, "content/docs/components/base", page + ".mdx"), `<ComponentPreview name="${page}-demo" />`);
    await writeFile(join(root, "examples/base", page + "-demo.tsx"), "export function Demo() {}");
  }
  const files = new Map();
  await importDocumentedExamples(root, root, files, new Set(["typography-example.tsx"]));
  assert.ok(files.has("documented/typography-demo.tsx"));
  assert.match(files.get("upstream/date-picker-example.tsx"), /source="documented\/date-picker-demo.tsx"/);
  assert.ok(!files.has("upstream/typography-example.tsx"));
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
  await assert.rejects(updateDemos(root, new Map([["example.tsx", "replacement"]])), /example\.tsx/);
  await assert.rejects(updateDemos(root, new Map([
    ["upstream/sample-example.tsx", "changed"], ["local/sidebar.tsx", "replacement"],
  ])), /local\/sidebar/);
  await assert.rejects(readFile(join(root, "upstream/sample-example.tsx")), { code: "ENOENT" });
  assert.equal(await readFile(join(root, "example.tsx"), "utf8"), "original");
});

test("a refresh removes only unused imports and restores them when upstream uses them", async t => {
  const root = await fixture(t);
  const file = "upstream/sample-example.tsx";
  const code = `// Imported from shadcn/ui
"use client"
import * as React from "react"
import "./style.css"
import { Button, Badge, type Props } from "./controls"
export default function Sample(props: Props) { return <Button {...props} /> }
`;
  const refresh = async source => {
    await updateDemos(root, new Map([[file, source]]));
    return readFile(join(root, file), "utf8");
  };
  const cleaned = await refresh(code);
  assert.equal(cleaned, code.replace('import * as React from "react"\n', "").replace("Badge, ", ""));
  assert.equal(await refresh(cleaned), cleaned);
  assert.equal(await refresh(code + "export { Badge, React }\n"), code + "export { Badge, React }\n");
});

test("a second import preserves local files and includes local and imported icons", async t => {
  const root = await fixture(t);
  const files = new Map([["upstream/sample-example.tsx", '<IconPlaceholder lucide="CopyIcon" />']]);
  await updateDemos(root, files);
  const icons = await readFile(join(root, "icons.generated.ts"), "utf8");
  assert.match(icons, /PanelLeftIcon/);
  assert.match(icons, /CopyIcon/);
  await updateDemos(root, files);
  assert.equal(await readFile(join(root, "icons.generated.ts"), "utf8"), icons);
  assert.equal(await readFile(join(root, "local/sidebar.tsx"), "utf8"), '<IconPlaceholder lucide="PanelLeftIcon" />');
});

test("stale imports stop the refresh before writes and leave local files alone", async t => {
  const root = await fixture(t);
  for (const dir of ["preview/cards", "audit-upstream/support"]) {
    await mkdir(join(root, dir), { recursive: true });
    await writeFile(join(root, dir, "old.tsx"), "original");
  }
  await assert.rejects(updateDemos(root, new Map([["mock-ai.ts", "replacement"]])), error => {
    assert.match(error.message, /audit-upstream\/support\/old.tsx/);
    assert.match(error.message, /preview\/cards\/old.tsx/);
    assert.doesNotMatch(error.message, /local\//);
    return true;
  });
  await assert.rejects(readFile(join(root, "mock-ai.ts")), { code: "ENOENT" });
  assert.equal(await readFile(join(root, "preview/cards/old.tsx"), "utf8"), "original");
});
