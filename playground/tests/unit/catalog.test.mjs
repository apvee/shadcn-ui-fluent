import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import manifest from "../../src/demos/audit-upstream/manifest.json" with { type: "json" };
import { componentNames, indexDemos } from "../../src/demos/catalog.ts";
import { currentPage, getHref } from "../../src/catalog/navigation.ts";

function files(...dirs) {
  return dirs.flatMap(dir => readdirSync(new URL("../../src/demos/" + dir, import.meta.url))
    .filter(name => name.endsWith(".tsx")).map(name => dir + "/" + name));
}

test("every page resolves exactly once and all supplemental examples are reachable", () => {
  const pages = indexDemos(files("upstream", "local/pages"), "-example.tsx");
  assert.deepEqual([...pages.keys(), "sidebar"].sort(), componentNames);
  const previews = indexDemos(files("audit-upstream", "local/previews"), ".tsx");
  assert.deepEqual(new Set(previews.keys()), new Set(Object.values(manifest).flat()));
  const extras = indexDemos(files("local/extras"), ".tsx");
  for (const name of [...extras.keys(), ...Object.keys(manifest)]) {
    assert.ok(componentNames.includes(name), name);
    assert.notEqual(name, "sidebar", "register Sidebar examples in SidebarExamples.tsx");
  }
  assert.ok(manifest.card.includes("card-rtl") && manifest.direction.includes("card-rtl"));
});

test("a local replacement cannot silently shadow the official demo", () => {
  assert.throws(() => indexDemos(["upstream/field-example.tsx", "local/pages/field-example.tsx"], "-example.tsx"), /field/);
});

test("the Gallery selects all and only the available cards", async () => {
  const { galleryCards } = await import("../../src/demos/preview/cards.ts");
  const cards = indexDemos(files("preview/cards", "local/cards"), ".tsx");
  assert.deepEqual([...galleryCards].sort(), [...cards.values()].sort());
});

test("catalog links round-trip and unknown pages fall back to Introduction", () => {
  for (const name of componentNames) {
    const page = { view: "component", name };
    assert.deepEqual(currentPage(getHref(page)), page);
  }
  assert.deepEqual(currentPage("?component=unknown"), { view: "introduction" });
  assert.deepEqual(currentPage("?view=gallery"), { view: "gallery" });
  assert.deepEqual(currentPage("?component=toast&view=gallery"), { view: "component", name: "toast" });
});

test("catalog search ignores spaces, hyphens and case, retaining partial matches", async () => {
  const { searchComponents } = await import("../../src/catalog/navigation.ts");
  for (const query of ["inputotp", " Input OTP ", "INPUT-otp"]) {
    assert.deepEqual(searchComponents(query), ["input-otp"]);
  }
  assert.deepEqual(searchComponents("input"), ["input", "input-group", "input-otp"]);
  assert.deepEqual(searchComponents("Dialog"), ["dialog", "alert-dialog"]);
  assert.deepEqual(searchComponents(" SELECT "), ["select", "native-select"]);
  assert.equal(searchComponents("  "), componentNames);
  assert.deepEqual(searchComponents("no-result-here"), []);
});

test("links to examples avoid form IDs and preserve existing Sidebar fragments", async () => {
  const { exampleAnchor } = await import("../../src/catalog/navigation.ts");
  assert.equal(exampleAnchor("Fluent intents"), "fluent-intents");
  assert.equal(exampleAnchor("Digits Only"), "example-digits-only");
  assert.equal(exampleAnchor("Variants & Sizes"), "example-variants-sizes");
  assert.equal(exampleAnchor("Permanent", "fixed"), "fixed");
});
