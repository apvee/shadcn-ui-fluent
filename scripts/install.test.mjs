import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import postcss from "postcss";

const root = fileURLToPath(new URL("../", import.meta.url));
const registry = JSON.parse(await readFile(join(root, "registry.json"), "utf8"));
const cli = join(root, "node_modules/shadcn/dist/index.js");
const mock = new URL("./github-fixture.mjs", import.meta.url).href;
const providers = ["FluentDocumentProvider.tsx", "FluentSectionProvider.tsx", "theme-mode.ts", "radius-tokens.ts"];
const dest = "styles/shadcn-ui-fluent";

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

for (const { file, name, customized, paths, inherited, components, componentDir } of [
  {
    file: "src/index.css", name: "theme", customized: true,
    paths: { "@/*": ["./src/*"] }, components: "@/components", componentDir: "src/components",
  },
  {
    file: "app/globals.css", name: "theme", customized: false,
    paths: { "@/*": ["./*"] }, components: "@/components", componentDir: "components",
  },
  {
    file: "src/app/globals.css", name: "theme-src-app", customized: true, inherited: true,
    paths: { "~/*": ["./src/*"] }, components: "~/shared/widgets", componentDir: "src/shared/widgets",
  },
]) {
  test(`shadcn add ${name} twice into ${file} and ${componentDir}/fluent`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "base-nova-install-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const item = registry.items.find((entry) => entry.name === name);
    const providerDir = `${componentDir}/fluent`;
    const styles = item.files.filter(f => !f.path.startsWith("theme/src/"));
    const prefix = components.split("/")[0];
    const read = (path) => readFile(join(dir, path), "utf8");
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
      [`${componentDir}/ui/button.tsx`]: "export const Button = () => <button />",
    };
    for (const [path, content] of Object.entries(inputs)) await put(path, content);
    await put(file, `@import "tailwindcss";
@import "shadcn/tailwind.css";
@custom-variant dark (&:is(.dark *));
${customized ? `@theme inline {
  --color-local: #123456;
  --radius-xl: 21px;
  --color-primary: #abcdef;
  --font-sans: var(--app-font);
  --shadow-md: none;
}` : ""}
:root { --primary: #123abc; --radius: 0.625rem; }
.dark { --primary: #abc123; }
.local { color: var(--primary); }
`);
    const install = (...args) => execFileSync(process.execPath, [
      "--import", mock, cli, "add", `apvee/shadcn-ui-fluent/${name}#${"a".repeat(40)}`, "-y", ...args,
    ], {
      cwd: dir, stdio: "pipe", encoding: "utf8",
      env: {
        ...process.env, REGISTRY_URL: "https://ui.shadcn.com/r", npm_config_offline: "true",
        npm_config_update_notifier: "false", npm_config_cache: join(dir, "cache"), npm_config_ignore_scripts: "true",
      },
    });
    const before = await read(file);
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
    const path = relative(dirname(file), dest).replaceAll("\\", "/");
    const preview = install("--dry-run").replaceAll("\\", "/");
    assert.ok(preview.includes(`${providerDir}/FluentDocumentProvider.tsx`), preview);
    assert.ok(preview.includes(`${dest}/tailwind.css`), preview);
    const cssDiff = install("--diff", file);
    assert.ok(cssDiff.includes(`${path}/tailwind.css`), cssDiff);
    assert.match(cssDiff, /--color-primary:\s*var\(--primary\)/);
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
      assert.deepEqual((await readdir(join(dir, dest))).sort(), styles.map(f => basename(f.path)).sort());
      for (const { path } of styles) {
        assert.equal(await read(join(dest, basename(path))), await readFile(join(root, path), "utf8"));
      }
    };
    install();
    await assertInstalled();
    const first = await read(file);
    const ast = postcss.parse(first);
    const blocks = ast.nodes.filter((node) => node.name === "theme" && node.params === "inline");
    assert.equal(blocks.length, 1);
    const aliases = blocks[0].nodes.filter((node) => node.type === "decl");
    const values = Object.fromEntries(aliases.map((node) => [node.prop.slice(2), node.value]));
    assert.equal(Object.keys(values).length, aliases.length);
    assert.deepEqual(values, { ...item.cssVars.theme, ...(customized && { "color-local": "#123456" }) });
    assert.match(values["radius-xl"], /^var\(--nova-radius-xl,/);
    assert.equal(values["color-primary"], "var(--primary)");
    assert.match(values["font-sans"], /^var\(--nova-font-sans,/);
    assert.match(values["shadow-md"], /^var\(--nova-shadow-md,/);
    assert.deepEqual(ast.nodes.filter((node) => node.name === "import").map((node) => node.params),
      ['"tailwindcss"', '"shadcn/tailwind.css"', `"${path}/tailwind.css"`]);
    assert.deepEqual(ast.nodes.filter((node) => node.type === "rule").map(String),
      postcss.parse(before).nodes.filter((node) => node.type === "rule").map(String));
    install();
    assert.equal(await read(file), first);
    for (const [path, content] of Object.entries(inputs)) assert.equal(await read(path), content);
    await assertInstalled();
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

    await t.test("a successful CLI exit can leave all ten stylesheets stale", async () => {
      // Model the 0.9 layout without requiring Git history or a network connection.
      const imported = styles.filter(f => f.path.endsWith(".css")).map(f => basename(f.path));
      assert.equal(imported.length, 10);
      for (const name of imported) await put(join(dest, name), "/* previous version */\n");
      install();
      for (const name of imported) {
        assert.equal(await read(join(dest, name)), "/* previous version */\n");
      }
      // Only replace the managed files in this disposable fixture.
      install("--overwrite");
      await assertInstalled();
      assert.equal(await read(file), first);
      for (const [path, content] of Object.entries(inputs)) assert.equal(await read(path), content);
    });

    if (file === "src/index.css") {
      await t.test("reinstall preserves legacy provider files for manual migration", async t => {
        const legacy = providers.map(name => join(dest, name));
        t.after(() => Promise.all(legacy.map(path => rm(join(dir, path)))));
        for (const path of legacy) await put(path, "// Local legacy provider\n");
        await rm(join(dir, providerDir), { recursive: true });
        install("--overwrite");
        for (const path of legacy) assert.equal(await read(path), "// Local legacy provider\n");
        await assertProviders();
      });

      await t.test("preview identifies local CSS edits and a missing license before overwrite", async () => {
        const local = join(dest, "fields.css");
        const modified = await read(local) + "\n.local-field { color: red; }\n";
        await put(local, modified);
        await rm(join(dir, dest, "LICENSE"));
        const preview = stripVTControlCharacters(install("--dry-run"));
        assert.match(preview, /fields\.css\s+overwrite/);
        assert.match(preview, /LICENSE\s+create/);
        assert.equal(await read(local), modified);
        assert.ok(!(await readdir(join(dir, dest))).includes("LICENSE"));
        install();
        assert.equal(await read(local), modified);
        install("--overwrite");
        await assertInstalled();
        assert.equal(await read(file), first);
      });
    }
  });
}

test("package CSS and both registry items expose the same typed aliases", async () => {
  const { themeAliases } = await import("../theme/scripts/tailwind.ts");
  const aliases = {};
  for (const { path } of registry.items[0].files.filter(file => file.path.endsWith(".css"))) {
    const ast = postcss.parse(await readFile(join(root, path), "utf8"));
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
  for (const item of registry.items) assert.deepEqual(item.cssVars, { theme: aliases });
});

test("both registry layouts deliver providers, runtime dependencies and mount guidance", async () => {
  assert.deepEqual(registry.items.map(item => item.name), ["theme", "theme-src-app"]);
  assert.equal(new Set(registry.items.map(item => item.docs)).size, 1);
  for (const { files, dependencies, docs } of registry.items) {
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
    const styles = files.filter(file => !file.path.startsWith("theme/src/"));
    assert.equal(styles.length, 13);
    for (const file of styles) {
      assert.equal(file.type, "registry:file");
      assert.match(file.path, /^(?:theme\/css\/[\w.-]+\.css|theme\/LICENSE\.[\w.-]+|LICENSE)$/);
      assert.equal(file.target, `~/${dest}/${basename(file.path)}`);
    }
    assert.match(docs, /components alias/);
    assert.match(docs, /@\/components\/fluent\/FluentDocumentProvider/);
    assert.match(docs, /FluentSectionProvider/);
    assert.match(docs, /existing FluentProvider/);
    assert.match(docs, /SHADCN_FLUENT_RADIUS_TOKENS/);
    assert.match(docs, /theme/);
  }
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
