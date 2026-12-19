import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import { format } from "prettier";

const root = fileURLToPath(new URL("../", import.meta.url));
const registry = JSON.parse(await readFile(join(root, "registry.json"), "utf8"));
const cli = join(root, "node_modules/shadcn/dist/index.js");
const mock = new URL("./github-fixture.mjs", import.meta.url).href;
const providers = ["FluentDocumentProvider.tsx", "FluentSectionProvider.tsx", "theme-mode.ts", "radius-tokens.ts"];
const dest = "styles/shadcn-ui-fluent";
const notices = ["theme/LICENSE.fluentui.txt", "theme/LICENSE.shadcn.md", "LICENSE"];

test("one fluent theme installs scoped CSS without imports or global aliases", () => {
  assert.deepEqual(registry.items.map(item => item.name), ["fluent"]);
  const [item] = registry.items;
  assert.equal(item.type, "registry:theme");
  assert.equal(item.cssVars, undefined);
  assert.ok(!Object.keys(item.css).some(key => key.startsWith("@import")));
  assert.ok(Object.keys(item.css["@layer components"]).length > 0);
  assert.ok(Object.keys(item.css["@layer utilities"]).length > 0);
});

test("Base Nova manifest matches the package and passes shadcn validation", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("./generate.mjs", import.meta.url)), "--check"]);
  execFileSync(process.execPath, [cli, "registry", "validate"], { cwd: root });
});

test("the registry and the optional package distribute the same MIT notice", async () => {
  const license = await readFile(join(root, "LICENSE"), "utf8");
  assert.equal(await readFile(join(root, "theme/LICENSE"), "utf8"), license);
  for (const item of registry.items) {
    assert.ok(item.files.some((file) => file.path === "LICENSE"));
  }
});

const layouts = [
  {
    file: "src/index.css",
    paths: { "@/*": ["./src/*"] }, components: "@/components", componentDir: "src/components",
  },
  {
    file: "app/globals.css",
    paths: { "@/*": ["./*"] }, components: "@/components", componentDir: "components",
  },
  {
    file: "src/app/globals.css", inherited: true,
    paths: { "~/*": ["./src/*"] }, components: "~/shared/widgets", componentDir: "src/shared/widgets",
  },
];

function assertCss(css, original) {
  const ast = postcss.parse(css);
  const host = ast.nodes.filter(node =>
    ["import", "custom-variant", "theme"].includes(node.name) || [":root", ".dark", ".local"].includes(node.selector));
  assert.deepEqual(host.map(String), postcss.parse(original).nodes.map(String));
  const scope = ast.nodes.find(node => node.selector?.includes(".fluent"));
  assert.ok(scope?.nodes.some(node => node.prop === "--primary" && node.value === "var(--colorBrandBackground)"));
  assert.ok(scope.nodes.some(node => node.prop === "--ring" && node.value === "var(--colorCompoundBrandStroke)"));
  for (const layer of ["components", "utilities"]) {
    assert.ok(ast.nodes.some(node => node.name === "layer" && node.params === layer && node.nodes?.length), layer);
  }
  const seen = new Set();
  const selectors = selectorParser();
  ast.walkRules(rule => {
    const selector = selectors.processSync(rule.selector.replaceAll("/**/", ""), { lossless: false });
    const key = `${rule.parent.name} ${rule.parent.params} ${selector}`;
    assert.ok(!seen.has(key), `Duplicate rule: ${key}`);
    seen.add(key);
  });
}

for (const { file, paths, inherited, components, componentDir } of layouts) {
  test(`shadcn add fluent into ${file} and ${componentDir}/fluent`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "base-nova-install-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const providerDir = `${componentDir}/fluent`;
    const button = `${componentDir}/ui/button.tsx`;
    const prefix = components.split("/")[0];
    const read = (path) => readFile(join(dir, path), "utf8");
    const hashButton = async () => createHash("sha256").update(await read(button)).digest("hex");
    const put = async (path, content) => {
      await mkdir(join(dir, dirname(path)), { recursive: true });
      await writeFile(join(dir, path), content);
    };
    const inputs = {
      "package.json": JSON.stringify({ private: true, dependencies: {
        tailwindcss: "4.3.5", "@fluentui/react-components": "^9.75.3", "@base-ui/react": "1.9.0",
      } }),
      "src/main.tsx": "// Keep existing root",
      "App.tsx": "// Keep existing App",
      "app/layout.tsx": "// Keep existing layout",
      "src/app/layout.tsx": "// Keep existing src layout",
      "src/theme.ts": "// Keep host theme ownership",
      ...(inherited && { "tsconfig.json": JSON.stringify({ extends: "./tsconfig.base.json" }) }),
      [inherited ? "tsconfig.base.json" : "tsconfig.json"]: JSON.stringify({ compilerOptions: { paths } }),
      "components.json": JSON.stringify({
        style: "base-nova", rsc: file.includes("app/"), tsx: true,
        tailwind: { config: "", css: file, baseColor: "neutral", cssVariables: true },
        aliases: { components, utils: `${prefix}/lib/utils`, ui: `${components}/ui` },
      }),
    };
    for (const [path, content] of Object.entries(inputs)) await put(path, content);
    await put(button, 'export const Button = () => <button className="bg-brand" data-local="custom" />');
    await put(file, `@import "tailwindcss";
@import "shadcn/tailwind.css";
@custom-variant dark (&:is(.dark *));
@theme inline {
  --color-local: #123456;
  --radius-xl: 21px;
  --color-primary: #abcdef;
  --font-sans: var(--app-font);
  --shadow-md: none;
}
:root { --primary: #123abc; --radius: 0.625rem; }
.dark { --primary: #abc123; }
.local { color: var(--primary); }
`);
    const install = (...args) => execFileSync(process.execPath, [
      "--import", mock, cli, "add", `apvee/shadcn-ui-fluent/fluent#${"a".repeat(40)}`, "-y", ...args,
    ], {
      cwd: dir, stdio: "pipe", encoding: "utf8",
      env: {
        ...process.env, REGISTRY_URL: "https://ui.shadcn.com/r", npm_config_offline: "true",
        npm_config_update_notifier: "false", npm_config_cache: join(dir, "cache"), npm_config_ignore_scripts: "true",
      },
    });
    const before = await read(file);
    const originalButton = await hashButton();
    const assertConsumer = async () => {
      assert.deepEqual(await readdir(join(dir, componentDir, "ui")), ["button.tsx"]);
      assert.equal(await hashButton(), originalButton);
      for (const [path, content] of Object.entries(inputs)) assert.equal(await read(path), content, path);
    };
    if (file === "src/index.css") {
      await t.test("an empty offline cache cannot silently omit provider dependencies", async () => {
        await put("package.json", JSON.stringify({ private: true, packageManager: "npm@11.0.0" }));
        assert.throws(() => install(), error => {
          assert.match(error.stdout + error.stderr, /ENOTCACHED|only-if-cached/);
          return true;
        });
        assert.equal(await read(file), before);
        assert.ok(!(await readdir(dir)).includes("styles"));
        assert.ok(!(await readdir(join(dir, componentDir))).includes("fluent"));
        await put("package.json", inputs["package.json"]);
      });
    }
    const preview = install("--dry-run").replaceAll("\\", "/");
    assert.ok(preview.includes(`${providerDir}/FluentDocumentProvider.tsx`), preview);
    assert.ok(preview.includes(`${dest}/LICENSE`), preview);
    const cssDiff = stripVTControlCharacters(install("--diff", file));
    assert.match(cssDiff, /\.fluent/);
    assert.doesNotMatch(cssDiff, /shadcn-ui-fluent\/tailwind\.css/);
    await assertConsumer();
    assert.equal(await read(file), before);
    assert.ok(!(await readdir(dir)).includes("styles"));
    assert.ok(!(await readdir(join(dir, componentDir))).includes("fluent"));
    const assertProviders = async () => {
      assert.deepEqual((await readdir(join(dir, providerDir))).sort(), [...providers].sort());
      for (const name of providers) {
        const code = await read(join(providerDir, name));
        assert.equal(code, await readFile(join(root, "theme/src", name), "utf8"));
        if (name.endsWith(".tsx")) {
          assert.match(code, /from "\.\/theme-mode";/);
          assert.match(code, /from "\.\/radius-tokens";/);
        }
      }
    };
    const assertInstalled = async () => {
      await assertProviders();
      assert.deepEqual((await readdir(join(dir, dest))).sort(), notices.map(path => basename(path)).sort());
      for (const path of notices) {
        assert.equal(await read(join(dest, basename(path))), await readFile(join(root, path), "utf8"));
      }
      await assertConsumer();
    };
    for (const printWidth of [80, 120, null]) {
      const mode = printWidth ? `Prettier at ${printWidth} columns` : "no formatter";
      await t.test(`three installs with ${mode} preserve the consumer and avoid duplicates`, async () => {
        await put(file, before);
        const normalize = css => printWidth ? format(css, { parser: "css", printWidth }) : css;
        const original = await normalize(before);
        let first;
        for (let pass = 1; pass <= 3; pass++) {
          install();
          await assertInstalled();
          const css = await normalize(await read(file));
          assertCss(css, original);
          first ??= css;
          assert.equal(css, first, `CSS changed on pass ${pass}`);
          if (printWidth) await put(file, css);
        }
      });
    }
    const installedCss = await read(file);
    if (file === "src/index.css") {
      await t.test("reinstall preserves an incompatible Base UI version in package.json", async t => {
        t.after(() => put("package.json", inputs["package.json"]));
        const manifest = JSON.parse(inputs["package.json"]);
        manifest.dependencies["@base-ui/react"] = "1.8.0";
        await put("package.json", JSON.stringify(manifest));
        install();
        assert.equal(JSON.parse(await read("package.json")).dependencies["@base-ui/react"], "1.8.0");
      });
    }

    await t.test("reinstall preserves local provider edits until explicitly overwritten", async () => {
      const target = join(providerDir, "FluentSectionProvider.tsx");
      const current = await read(target);
      const local = "// Local provider change\n" + current;
      await put(target, local);
      const diff = stripVTControlCharacters(install("--diff", target));
      assert.match(diff, /-\s*\/\/ Local provider change/);
      assert.equal(await read(target), local);
      install();
      assert.equal(await read(target), local);
      install("--overwrite");
      assert.equal(await read(target), current);
    });

    await assertInstalled();
    assert.equal(await read(file), installedCss);

    if (file === "src/index.css") {
      await t.test("reinstall preserves legacy providers and stylesheets for manual migration", async t => {
        const legacy = [...providers, "tailwind.css", "fields.css"].map(name => join(dest, name));
        t.after(() => Promise.all(legacy.map(path => rm(join(dir, path)))));
        for (const path of legacy) await put(path, "/* Local legacy file */\n");
        await rm(join(dir, providerDir), { recursive: true });
        install("--overwrite");
        for (const path of legacy) assert.equal(await read(path), "/* Local legacy file */\n");
        assert.equal(await read(file), installedCss);
        await assertProviders();
      });

      await t.test("preview identifies local license edits and a missing notice before overwrite", async () => {
        const local = join(dest, "LICENSE.shadcn.md");
        const modified = await read(local) + "\nLocal notice\n";
        await put(local, modified);
        await rm(join(dir, dest, "LICENSE"));
        const preview = stripVTControlCharacters(install("--dry-run"));
        assert.match(preview, /LICENSE\.shadcn\.md\s+overwrite/);
        assert.match(preview, /LICENSE\s+create/);
        assert.equal(await read(local), modified);
        assert.ok(!(await readdir(join(dir, dest))).includes("LICENSE"));
        install();
        assert.equal(await read(local), modified);
        install("--overwrite");
        await assertInstalled();
        assert.equal(await read(file), installedCss);
      });
    }
  });
}

test("the optional package keeps its typed aliases", async () => {
  const { themeAliases } = await import("../theme/scripts/tailwind.ts");
  const aliases = {};
  for (const file of await readdir(join(root, "theme/css"))) {
    if (!file.endsWith(".css")) continue;
    const ast = postcss.parse(await readFile(join(root, "theme/css", file), "utf8"));
    ast.walkAtRules("theme", rule => {
      if (rule.params !== "inline") return;
      rule.walkDecls(/^--/, ({ prop, value }) => {
        const name = prop.slice(2);
        assert.ok(!Object.hasOwn(aliases, name), prop);
        aliases[name] = value;
      });
    });
  }
  assert.equal(Object.keys(aliases).length, 53);
  assert.deepEqual(aliases, themeAliases);
});

test("fluent delivers providers, licenses, runtime dependencies and mount guidance", async () => {
  const [{ files, dependencies, docs }] = registry.items;
  assert.deepEqual(dependencies, ["@fluentui/react-components", "@base-ui/react"]);
  const sources = files.filter(file => /\.tsx?$/.test(file.path));
  for (const file of sources.filter(file => file.path.endsWith(".tsx"))) {
    const code = await readFile(join(root, file.path), "utf8");
    assert.match(code, /^"use client";/);
    assert.match(code, /from "\.\/theme-mode";/, "Next.js must resolve the copied TS module");
    assert.match(code, /from "\.\/radius-tokens";/, "Next.js must resolve the copied radius tokens");
  }
  assert.deepEqual(sources, providers.map(name => ({
    type: "registry:file", path: "theme/src/" + name, target: "@components/fluent/" + name,
  })));
  const licenses = files.filter(file => !file.path.startsWith("theme/src/"));
  assert.deepEqual(licenses.map(file => file.path).sort(), [...notices].sort());
  for (const file of licenses) {
    assert.equal(file.type, "registry:file");
    assert.equal(file.target, `~/${dest}/${basename(file.path)}`);
  }
  assert.match(docs, /components alias/);
  assert.match(docs, /@\/components\/fluent\/FluentDocumentProvider/);
  assert.match(docs, /FluentSectionProvider/);
  assert.match(docs, /existing FluentProvider/);
  assert.match(docs, /SHADCN_FLUENT_RADIUS_TOKENS/);
  assert.match(docs, /theme/);
});

test("the local GitHub reader rejects unrelated files and origins", () => {
  for (const url of [
    `https://raw.githubusercontent.com/apvee/shadcn-ui-fluent/${"a".repeat(40)}/package.json`,
    `https://raw.githubusercontent.com/apvee/shadcn-ui-fluent/${"a".repeat(40)}/theme/css/../../README.md`,
    "https://example.com/registry.json",
  ]) {
    const probe = spawnSync(process.execPath, ["--import", mock, "--input-type=module", "-e",
      `await fetch(${JSON.stringify(url)})`], { encoding: "utf8" });
    assert.equal(probe.status, 1, url);
    assert.match(probe.stderr, /Unexpected registry request/);
  }
});
