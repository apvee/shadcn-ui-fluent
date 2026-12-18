import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { link, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const root = fileURLToPath(new URL("../", import.meta.url));
const registry = JSON.parse(await readFile(join(root, "registry.json"), "utf8"));
const cli = join(root, "node_modules/shadcn/dist/index.js");
const mock = new URL("./github-fixture.mjs", import.meta.url).href;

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

for (const [file, name, customized] of [
  ["src/index.css", "theme", true],
  ["app/globals.css", "theme", false],
  ["src/app/globals.css", "theme-src-app", true],
]) {
  test(`shadcn add ${name} twice into ${file}`, async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "base-nova-install-"));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const item = registry.items.find((entry) => entry.name === name);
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
      "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "~/*": ["./*"] } } }),
      "components.json": JSON.stringify({
        style: "base-nova", rsc: file.includes("app/"), tsx: true,
        tailwind: { config: "", css: file, baseColor: "neutral", cssVariables: true },
        aliases: { components: "~/components", utils: "~/lib/utils", ui: "~/components/ui" },
      }),
      "components/ui/button.tsx": "export const Button = () => <button />",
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
      cwd: dir, stdio: "pipe",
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
        await put("package.json", inputs["package.json"]);
      });
    }
    install("--dry-run");
    assert.equal(await read(file), before);
    assert.ok(!(await readdir(dir)).includes("styles"));
    install();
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
    const dest = "styles/shadcn-ui-fluent";
    const path = relative(dirname(file), dest).replaceAll("\\", "/");
    assert.deepEqual(ast.nodes.filter((node) => node.name === "import").map((node) => node.params),
      ['"tailwindcss"', '"shadcn/tailwind.css"', `"${path}/tailwind.css"`]);
    assert.deepEqual(ast.nodes.filter((node) => node.type === "rule").map(String),
      postcss.parse(before).nodes.filter((node) => node.type === "rule").map(String));
    install();
    assert.equal(await read(file), first);
    for (const [path, content] of Object.entries(inputs)) assert.equal(await read(path), content);
    for (const f of item.files) {
      assert.ok(f.path === "LICENSE" || f.path.startsWith("theme/"));
      assert.equal(await read(f.target.slice(2)), await readFile(join(root, f.path), "utf8"));
    }
    const check = () => spawnSync(process.execPath, [
      join(root, "scripts/check-upgrade.mjs"), join(dir, dest),
    ], { cwd: dir, encoding: "utf8" });
    const clean = check();
    assert.equal(clean.status, 0, clean.stderr);

    if (file === "src/index.css") {
      const statement = `@import "${path}/tailwind.css";`;
      const quoted = statement.replaceAll('"', "'");
      const checkApp = (...args) => spawnSync(process.execPath, [
        join(root, "scripts/check-upgrade.mjs"), "--app", dir, ...args,
      ], { encoding: "utf8" });

      await t.test("an incompatible installed Base UI cannot pass the application check", async () => {
        await put("node_modules/@base-ui/react/package.json", JSON.stringify({ version: "1.8.0" }));
        const conflict = checkApp("--fix-import");
        assert.equal(conflict.status, 1);
        assert.match(conflict.stderr, /@base-ui\/react 1\.8\.0/);
        assert.equal(await read(file), first);
        await put("node_modules/@base-ui/react/package.json", JSON.stringify({ version: "1.9.0" }));
        assert.equal(checkApp().status, 0);
      });

      await t.test("the app check rejects ineffective imports and alias conflicts without editing CSS", async t => {
        t.after(() => put(file, first));
        const original = first.replace(statement, quoted);
        for (const [css, diagnostic] of [
          [first.replace(statement, `/* ${statement} */`), /import/i],
          [first.replace(statement, "") + "\n" + statement, /before/i],
          [statement + "\n" + first.replace(statement, ""), /after/i],
          [first.replace(statement, `@media print { ${statement} }`), /import/i],
          [original.replace(quoted, quoted + " " + statement.replace(";", " layer(base);")), /import/i],
          [original.replace(quoted, quoted + ` @import url("${path}/tailwind.css");`), /import/i],
          [original.replace(quoted, quoted + ' @import "@apvee/shadcn-ui-fluent/tailwind.css";'), /import/i],
          [original.replace(quoted, quoted + " " + statement.replace(";", " /* keep */;")), /import/i],
          [original.replace(quoted, quoted + ' @import "tw-animate-css";'), /import/i],
          [original.replace(quoted, quoted + ' @import "../../styles/shadcn-ui-fluent/tailwind.css";'), /import/i],
          [original.replace("@theme inline", "@theme inline { --color-local: red; }\n@theme inline"), /first/i],
          [original.replace("--color-primary: var(--primary);", ""), /--color-primary/],
          [original.replace("--color-primary: var(--primary)", "--color-primary: red"), /--color-primary/],
          [original.replace("'Geist Variable'", "'Geist  Variable'"), /--font-sans/],
          [original + "\n@theme inline { --color-primary: var(--primary); }", /--color-primary/],
          [original + "\n@theme { --color-primary: red; }", /--color-primary/],
          [original + "\n@theme inline { --color-*: initial; }", /--color-\*/],
        ]) {
          await put(file, css);
          const result = checkApp("--fix-import");
          assert.equal(result.status, 1, result.stderr);
          assert.match(result.stderr, diagnostic);
          assert.equal(await read(file), css);
        }
      });

      await t.test("repair preserves unrelated imports, comments, formatting and custom rules", async t => {
        t.after(() => put(file, first));
        const extra = `/* ${statement} */\n@import './other/tailwind.css';\n`;
        const base = "\uFEFF" + first.replace(statement, extra + statement + " /* keep */")
          .replace("'Geist Variable'", '"Geist Variable"')
          .replaceAll("\n", "\r\n");
        const variant = quoted.replace("/tailwind.css", "/./tailwind.css");
        const changed = base.replace(statement + " /* keep */", variant + "\r\n" + statement + " /* keep */");
        await put(file, changed);
        const duplicate = checkApp();
        assert.equal(duplicate.status, 1, duplicate.stderr);
        assert.match(duplicate.stderr, /2 imports/);
        assert.equal(await read(file), changed);
        const repaired = checkApp("--fix-import");
        assert.equal(repaired.status, 0, repaired.stderr);
        assert.equal(await read(file), base);
        assert.equal(checkApp().status, 0);
      });

      await t.test("repair refuses to write through a hard link", async t => {
        const copy = join(dir, "linked.css");
        t.after(async () => { await rm(copy); await put(file, first); });
        const changed = first.replace(statement, quoted);
        await put(file, changed);
        await link(join(dir, file), copy);
        const result = checkApp("--fix-import");
        assert.equal(result.status, 1, result.stderr);
        assert.match(result.stderr, /hard link/i);
        assert.equal(await readFile(copy, "utf8"), changed);
      });
    }

    await t.test("upgrade checks also reject a stale provider implementation", async () => {
      const file = item.files.find(f => f.path.endsWith("FluentSectionProvider.tsx"));
      const target = file.target.slice(2);
      const current = await read(target);
      await put(target, "// Local provider change\n" + current);
      install();
      const stale = check();
      assert.equal(stale.status, 1);
      assert.match(stale.stderr, /Different: FluentSectionProvider\.tsx/);
      await put(target, current);
      assert.equal(check().status, 0);
    });

    await t.test("a successful CLI exit can leave all ten stylesheets stale", async () => {
      // Model the 0.9 layout without requiring Git history or a network connection.
      const imported = item.files.filter(f => f.path.endsWith(".css"));
      assert.equal(imported.length, 10);
      for (const f of imported) await put(f.target.slice(2), "/* previous version */\n");
      install();
      const stale = check();
      assert.equal(stale.status, 1);
      for (const f of imported) {
        const path = f.target.slice(2);
        assert.ok(stale.stderr.includes(path.slice(dest.length + 1)), stale.stderr);
        assert.equal(await read(path), "/* previous version */\n");
      }
      // Only replace the managed files in this disposable fixture.
      install("--overwrite");
      assert.equal(check().status, 0);
      assert.equal(await read(file), first);
      for (const [path, content] of Object.entries(inputs)) assert.equal(await read(path), content);
    });

    if (file === "src/index.css") {
      const local = dest + "/fields.css";
      const modified = await read(local) + "\n.local-field { color: red; }\n";
      await put(local, modified);
      install();
      await rm(join(dir, dest, "LICENSE"));
      const conflict = check();
      assert.equal(conflict.status, 1);
      assert.match(conflict.stderr, /fields\.css/);
      assert.match(conflict.stderr, /LICENSE/);
      assert.equal(await read(local), modified);
      assert.equal(await read(file), first);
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
    }
    assert.deepEqual(sources, [
      "FluentDocumentProvider.tsx", "FluentSectionProvider.tsx", "theme-mode.ts",
    ].map(name => ({
      type: "registry:file", path: "theme/src/" + name, target: "~/styles/shadcn-ui-fluent/" + name,
    })));
    assert.match(docs, /FluentDocumentProvider/);
    assert.match(docs, /FluentSectionProvider/);
    assert.match(docs, /existing FluentProvider/);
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
