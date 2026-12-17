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

test("playground accents change only the expected Fluent brand fallbacks in each mode", async () => {
  const { galleryAccent } = await import("../src/demos/preview/gallery-accents.ts");
  const { teamsLightTheme, teamsDarkTheme } = await import("@fluentui/react-theme");
  assert.equal(galleryAccent(null), "web");
  assert.equal(galleryAccent("unknown"), "web");
  const css = await readFile(new URL("../src/demos/preview/gallery-accents.generated.css", import.meta.url), "utf8");
  const tokens = [
    "colorBrandBackground", "colorBrandBackgroundHover", "colorBrandBackgroundPressed",
    "colorBrandBackground2", "colorBrandBackgroundInvertedSelected",
    "colorBrandForegroundLink", "colorBrandForegroundLinkHover", "colorBrandForegroundLinkPressed",
    "colorBrandStroke1", "colorBrandStroke2Contrast",
    "colorCompoundBrandBackground", "colorCompoundBrandBackgroundHover", "colorCompoundBrandBackgroundPressed",
    "colorCompoundBrandStroke", "colorCompoundBrandStrokeHover", "colorCompoundBrandStrokePressed",
    "colorCompoundBrandForeground1", "colorCompoundBrandForeground1Hover", "colorCompoundBrandForeground1Pressed",
    "colorNeutralForeground2BrandSelected",
  ];
  for (const accent of ["teams", "office"]) {
    assert.equal(galleryAccent(accent), accent);
    const palette = [];
    for (const mode of ["", ".dark"]) {
      const marker = `.fluent[data-gallery-accent="${accent}"]${mode} {`;
      assert.ok(css.includes(marker), marker);
      const block = css.split(marker)[1].split("}")[0];
      assert.equal(block.match(/--[\w-]+:/g)?.length, tokens.length);
      const teams = mode ? teamsDarkTheme : teamsLightTheme;
      palette.push(tokens.map((token) => {
        const value = block.match(new RegExp(`--nova-fallback-${token}: (#[a-f0-9]{6});`, "i"));
        assert.ok(value, token);
        if (accent === "teams") assert.equal(value[1], teams[token], token);
        else assert.notEqual(value[1], teams[token], token);
        if (!mode && token === "colorBrandForegroundLink") {
          const [red, green, blue] = value[1].slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255)
            .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
          const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
          assert.ok(1.05 / (luminance + 0.05) >= 4.5, accent);
        }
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
  assert.equal(cn("border-(length:--stroke-thin)", "border-primary"),
    "border-(length:--stroke-thin) border-primary");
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

test("the introduction and variant demos render the Base Nova controls", async (t) => {
  const { createServer } = await import("vite");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const server = await createServer({
    cacheDir: "node_modules/.vite-test",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { Header } = await server.ssrLoadModule("/src/Header.tsx");
  const { SidebarProvider } = await server.ssrLoadModule("/src/components/ui/sidebar.tsx");
  const { TooltipProvider } = await server.ssrLoadModule("/src/components/ui/tooltip.tsx");
  for (const skin of ["nova", "fluent"]) {
    const theme = { skin, mode: "light", activeAccent: skin === "fluent" ? "web" : undefined };
    const html = renderToStaticMarkup(createElement(SidebarProvider, null,
      createElement(TooltipProvider, null, createElement(Header, { theme }))));
    assert.equal(html.includes("Fluent accent"), skin === "fluent");
    assert.ok(html.includes("md:in-[.fluent]:ps-(--space-x-md)"));
  }

  const { Introduction } = await server.ssrLoadModule("/src/Introduction.tsx");
  const repository = "https://github.com/apvee/shadcn-ui-fluent";
  const introduction = renderToStaticMarkup(createElement(Introduction, { repository }));
  for (const href of ["?view=gallery", repository + "/blob/main/README.md#wrap-the-app-in-fluentprovider", repository + "/blob/main/README.md#install-into-an-existing-base-nova-app"]) {
    assert.ok(introduction.includes(`href="${href}"`), href);
  }
  assert.doesNotMatch(introduction, /view=provider/);
  assert.match(introduction, /data-token-boundary/);
  assert.match(introduction, /<label [^>]*for="project-name"/);
  assert.match(introduction, /<input [^>]*id="project-name"/);
  assert.match(introduction, /<button [^>]*type="reset"/);

  async function renderSlots(name, slot, props, exportName = "default") {
    const demo = await server.ssrLoadModule(`/src/demos/${name}.tsx`);
    const html = renderToStaticMarkup(createElement(demo[exportName], props));
    return (html.match(/<[^>]+>/g) ?? []).filter(tag => tag.includes(`data-slot="${slot}"`));
  }

  const collapsible = await renderSlots("local/pages/collapsible-example", "input");
  const ids = collapsible.map(tag => tag.match(/ id="([^"]+)"/)?.[1]).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "each radius control needs its own label target");

  const { tableClassName, paymentClassName } = await server.ssrLoadModule("/src/demos/TableDensity.tsx");
  assert.equal(tableClassName("medium", false), "");
  assert.deepEqual(tableClassName("extra-small", true).split(" ").sort(), ["fluent-table-card", "fluent-table-extra-small"]);
  for (const status of ["pending", "processing"]) assert.doesNotMatch(paymentClassName(status), /fluent-status/);
  assert.match(paymentClassName("success"), /fluent-status-success/);
  assert.match(paymentClassName("failed"), /fluent-status-error/);

  const alerts = await renderSlots("AlertIntents", "alert");
  assert.equal(alerts.length, 4);
  for (const intent of ["info", "success", "warning", "error"]) {
    assert.ok(alerts.some(tag => tag.includes(`fluent-intent-${intent}`)), intent);
  }

  const fieldDemo = await server.ssrLoadModule("/src/demos/local/pages/field-example.tsx");
  const fieldTags = renderToStaticMarkup(createElement(fieldDemo.default)).match(/<[^>]+>/g);
  for (const name of ["input", "textarea", "select", "native-select", "switch", "slider", "otp"]) {
    const id = `${name}-invalid-error`;
    assert.ok(fieldTags.some(tag => tag.includes('data-slot="field-error"') && tag.includes(`id="${id}"`)), name);
    assert.ok(fieldTags.some(tag => tag.includes(`aria-describedby="${id}"`) && tag.includes('aria-invalid="true"')), name);
  }

  for (const [demo, exportName, count] of [
    ["local/extras/table", "default", 2],
    ["local/documented/data-table-demo", "DataTableDemo", 1],
    ["local/documented/data-table-rtl", "DataTableRtl", 1],
  ]) {
    const controls = await renderSlots(demo, "switch", undefined, exportName);
    assert.equal(controls.length, 1, demo);
    assert.ok(controls.every(tag => tag.includes('aria-checked="false"')), demo);
    const tables = await renderSlots(demo, "table", undefined, exportName);
    assert.equal(tables.length, count, demo);
    assert.ok(tables.every(tag => !/data-size=|data-appearance=|fluent-table-/.test(tag)), demo);
  }

  const cards = await renderSlots("CardAppearances", "card");
  assert.equal(cards.length, 16);
  assert.equal(cards.filter(tag => !tag.includes("fluent-card-")).length, 4);
  for (const value of ["filled-alternative", "outline", "subtle"]) {
    assert.equal(cards.filter(tag => tag.includes(`fluent-card-${value}`)).length, 4, value);
  }

  for (const [kind, slot] of Object.entries({
    input: "input", textarea: "textarea", select: "select-trigger", "native-select": "native-select-wrapper",
    combobox: "input-group", "input-group": "input-group", "input-group-textarea": "input-group",
  })) {
    const tags = await renderSlots("FieldAppearances", slot, { kind });
    const text = kind === "input" || kind === "textarea";
    const states = text ? 4 : 3;
    const appearances = kind.endsWith("textarea") ? 3 : 4;
    assert.equal(tags.length, appearances * states, kind);
    assert.equal(tags.filter(tag => !tag.includes("fluent-field-")).length, states, kind);
    if (text) assert.equal(tags.filter(tag => /readonly/i.test(tag)).length, appearances);
    if (kind === "combobox" || kind === "native-select") {
      const controls = await renderSlots("FieldAppearances", kind === "combobox" ? "input-group-control" : kind, { kind });
      assert.equal(controls.length, tags.length);
      assert.ok(tags.every(tag => tag.includes("w-full")));
      assert.ok(controls.every(tag => tag.includes('id="' + kind + '-appearance-') && !tag.includes("fluent-field-")));
      assert.equal(controls.filter(tag => tag.includes('aria-invalid="true"')).length, appearances);
      if (kind === "combobox") assert.ok(controls.every(tag => tag.includes('role="combobox"')));
    }
    for (const value of ["underline", "filled-lighter", "filled-darker"]) {
      const count = tags.filter(tag => tag.includes(`fluent-field-${value}`)).length;
      assert.equal(count, value === "underline" && kind.endsWith("textarea") ? 0 : states, kind);
    }
  }
});

test("Nova uses the built-in indeterminate state only on the Progress page", async () => {
  const css = await readFile(new URL("../src/demos/local/pages/progress-example.css", import.meta.url), "utf8");
  const demo = await readFile(new URL("../src/demos/local/pages/progress-example.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(css + demo, /playground-progress-indeterminate/);
  assert.ok(demo.includes('import "./progress-example.css"'));
  assert.ok(demo.includes("value={null}"));
  assert.ok(css.includes('.playground:not(.fluent) [data-component="progress"] [data-slot="progress-indicator"][data-indeterminate]'));
  assert.ok(css.includes("prefers-reduced-motion: no-preference"));
});
