import assert from "node:assert/strict";
import { readFile, realpath } from "node:fs/promises";
import test from "node:test";

test("the Playground resolves the local theme through its public workspace export", async () => {
  const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(manifest.dependencies["@apvee/shadcn-ui-fluent"], "workspace:*");
  const entry = new URL(import.meta.resolve("@apvee/shadcn-ui-fluent/tailwind.css"));
  assert.equal(await realpath(entry), await realpath(new URL("../../theme/css/tailwind.css", import.meta.url)));
  const css = await readFile(new URL("../src/index.css", import.meta.url), "utf8");
  assert.ok(css.includes('@import "@apvee/shadcn-ui-fluent/tailwind.css"'));
});

test("every registry control is byte-identical to the files written by shadcn", async () => {
  const { createHash } = await import("node:crypto");
  const { readdir } = await import("node:fs/promises");
  const root = new URL("../", import.meta.url);
  const { hashes } = JSON.parse(await readFile(new URL("src/demos/registry-install.json", root), "utf8"));
  const files = await readdir(new URL("src/components/ui/", root));
  assert.equal(files.length, 64);
  assert.deepEqual(files.sort(), Object.keys(hashes).map((name) => name.split("/").at(-1)).sort());
  for (const [file, hash] of Object.entries(hashes)) {
    assert.equal(createHash("sha256").update(await readFile(new URL(file, root))).digest("hex"), hash, file);
  }
});

test("gallery accents supply Fluent primary, interaction, ring and sidebar fallbacks in each mode", async () => {
  const css = await readFile(new URL("../src/demos/preview/gallery-accents.generated.css", import.meta.url), "utf8");
  for (const accent of ["teams", "office"]) {
    const palette = [];
    for (const mode of ["", ".dark"]) {
      const marker = `[data-skin="fluent"][data-gallery-accent="${accent}"]${mode} {`;
      assert.ok(css.includes(marker), marker);
      const block = css.split(marker)[1].split("}")[0];
      palette.push([
        "colorBrandBackground", "colorBrandBackgroundHover", "colorBrandBackgroundPressed",
        "colorBrandForegroundLink", "colorBrandForegroundLinkHover", "colorBrandForegroundLinkPressed",
        "colorCompoundBrandStroke", "colorCompoundBrandForeground1", "colorNeutralForeground2BrandSelected",
      ].map((token) => {
        const value = block.match(new RegExp(`--nova-fallback-${token}: (#[a-f0-9]{6});`, "i"));
        assert.ok(value, token);
        return value[1];
      }));
    }
    assert.notDeepEqual(palette[0], palette[1]);
  }
});

test("semantic spacing composes with the installed cn helper", async () => {
  const { cn } = await import("cn");
  for (const prefix of ["", "sm:", "hover:"]) {
    for (const axis of ["x", "y"]) {
      const base = prefix + "p" + axis + "-4";
      const semantic = prefix + "p" + axis + "-(--space-" + axis + "-md)";
      assert.equal(cn(base, semantic), semantic);
      assert.equal(cn(semantic, base), base);
    }
  }
  assert.equal(cn("border-(length:--fluent-strokeWidthThin)", "border-primary"),
    "border-(length:--fluent-strokeWidthThin) border-primary");
});

test("the provider demo changes the whole primary interaction palette", async () => {
  const { providerThemes } = await import("../src/providerThemes.ts");
  for (const mode of ["light", "dark"]) {
    const purple = providerThemes.purple[mode];
    const green = providerThemes.green[mode];
    const states = ["colorBrandBackground", "colorBrandBackgroundHover", "colorBrandBackgroundPressed"];
    for (const theme of [purple, green]) {
      assert.equal(new Set(states.map(key => theme[key])).size, states.length);
    }
    for (const key of [...states, "colorCompoundBrandStroke", "colorBrandForegroundLink"]) {
      assert.notEqual(purple[key], green[key], `${mode} ${key}`);
    }
  }
});

test("the payment tables announce the same order as their sort arrow", async () => {
  const { tableSort } = await import("../src/demos/table-sort.ts");
  const { ArrowDown, ArrowUp, ArrowUpDown } = await import("lucide-react");
  assert.deepEqual(tableSort(false), { ariaSort: "none", Icon: ArrowUpDown });
  assert.deepEqual(tableSort("asc"), { ariaSort: "ascending", Icon: ArrowUp });
  assert.deepEqual(tableSort("desc"), { ariaSort: "descending", Icon: ArrowDown });
});

test("the variant demos forward attributes to the Base Nova slots", async (t) => {
  const { createServer } = await import("vite");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const server = await createServer({
    cacheDir: "node_modules/.vite-test",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  async function renderSlots(name, slot, props, exportName = "default") {
    const demo = await server.ssrLoadModule(`/src/demos/${name}.tsx`);
    const html = renderToStaticMarkup(createElement(demo[exportName], props));
    return (html.match(/<[^>]+>/g) ?? []).filter(tag => tag.includes(`data-slot="${slot}"`));
  }

  const alerts = await renderSlots("AlertIntents", "alert");
  assert.equal(alerts.length, 4);
  for (const intent of ["info", "success", "warning", "error"]) {
    assert.ok(alerts.some(tag => tag.includes(`data-intent="${intent}"`)), intent);
  }

  const fieldDemo = await server.ssrLoadModule("/src/demos/upstream/field-example.tsx");
  const fieldTags = renderToStaticMarkup(createElement(fieldDemo.default)).match(/<[^>]+>/g);
  for (const name of ["input", "textarea", "select", "native-select", "switch", "slider", "otp"]) {
    const id = `${name}-invalid-error`;
    assert.ok(fieldTags.some(tag => tag.includes('data-slot="field-error"') && tag.includes(`id="${id}"`)), name);
    assert.ok(fieldTags.some(tag => tag.includes(`aria-describedby="${id}"`) && tag.includes('aria-invalid="true"')), name);
  }

  for (const [demo, exportName, count] of [
    ["audit-local/table", "default", 2],
    ["documented/data-table-demo", "DataTableDemo", 1],
    ["documented/data-table-rtl", "DataTableRtl", 1],
  ]) {
    const controls = await renderSlots(demo, "switch", undefined, exportName);
    assert.equal(controls.length, 1, demo);
    assert.ok(controls.every(tag => tag.includes('aria-checked="false"')), demo);
    const tables = await renderSlots(demo, "table", undefined, exportName);
    assert.equal(tables.length, count, demo);
    assert.ok(tables.every(tag => tag.includes('data-size="medium"') && !tag.includes("data-appearance=")), demo);
  }

  const cards = await renderSlots("CardAppearances", "card");
  assert.equal(cards.length, 16);
  assert.equal(cards.filter(tag => !tag.includes("data-appearance=")).length, 4);
  for (const value of ["filled-alternative", "outline", "subtle"]) {
    assert.equal(cards.filter(tag => tag.includes(`data-appearance="${value}"`)).length, 4, value);
  }

  for (const [kind, slot] of Object.entries({
    input: "input", textarea: "textarea", select: "select-trigger", "native-select": "native-select",
    combobox: "input-group-control", "input-group": "input-group", "input-group-textarea": "input-group",
  })) {
    const tags = await renderSlots("FieldAppearances", slot, { kind });
    assert.equal(tags.length, kind.endsWith("textarea") ? 9 : 12, kind);
    assert.equal(tags.filter(tag => !tag.includes("data-appearance=")).length, 3, kind);
    if (kind === "combobox") assert.ok(tags.every(tag => tag.includes('role="combobox"')));
    for (const value of ["underline", "filled-lighter", "filled-darker"]) {
      const count = tags.filter(tag => tag.includes(`data-appearance="${value}"`)).length;
      assert.equal(count, value === "underline" && kind.endsWith("textarea") ? 0 : 3, kind);
    }
  }
});

test("Nova uses the built-in indeterminate state only on the Progress page", async () => {
  const css = await readFile(new URL("../src/demos/upstream/progress-example.css", import.meta.url), "utf8");
  const demo = await readFile(new URL("../src/demos/upstream/progress-example.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(css + demo, /playground-progress-indeterminate/);
  assert.ok(demo.includes('import "./progress-example.css"'));
  assert.ok(demo.includes("value={null}"));
  assert.ok(css.includes('[data-skin="nova"] [data-component="progress"] [data-slot="progress-indicator"][data-indeterminate]'));
  assert.ok(css.includes("prefers-reduced-motion: no-preference"));
});
