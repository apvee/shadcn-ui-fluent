import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import postcss from "postcss";

const root = join(import.meta.dirname, "..");
const previous = "14eb354e1bd228d35b2be37172222e96822428aa";
const current = "a".repeat(40);
const styles = "styles/shadcn-ui-fluent";
const projectNotice = join(styles, "LICENSE");
const fixture = join(import.meta.dirname, "fixtures/nova-fluent");
const read = path => readFile(path, "utf8");
const nova = (await read(join(fixture, "nova.css"))).replace("--color-primary: var(--primary)", "--color-primary: #abcdef");
const localRule = ".local-field { padding-inline: 9px; }\n";
const localCss = `
@theme inline { --color-destructive-foreground: var(--destructive-foreground, var(--primary-foreground)); }
.local { --nova-local: red; color: var(--nova-local); }
`;
const localAlias = "--radius-lg: 17px;";
const localProvider = "// Local provider edit\n";

async function put(dir, path, text) {
  await mkdir(join(dir, dirname(path)), { recursive: true });
  await writeFile(join(dir, path), text);
}

async function snapshot(dir) {
  const files = {};
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files[relative(dir, path)] = await read(path);
  }
  return files;
}

function install(dir, registry, name = "fluent") {
  const revision = name === "fluent" ? current : previous;
  execFileSync(process.execPath, [
    "--import", new URL("./github-fixture.mjs", import.meta.url).href,
    join(root, "node_modules/shadcn/dist/index.js"), "add", `apvee/shadcn-ui-fluent/${name}#${revision}`, "-y",
  ], {
    // -y still prompts for a locally modified provider. EOF exits before the CSS update.
    cwd: dir, input: "n\n", stdio: "pipe", encoding: "utf8",
    env: {
      ...process.env, FLUENT_FIXTURE_ROOT: registry, FLUENT_FIXTURE_REVISION: revision,
      REGISTRY_URL: "https://ui.shadcn.com/r", npm_config_offline: "true",
      npm_config_update_notifier: "false", npm_config_ignore_scripts: "true",
    },
  });
}

// Rehearse a reviewed migration, using the consumer's pre-install stylesheet
// to recover values that the old CLI overwrote or added.
async function removeLegacy(app, entry, old, name) {
  const { items } = JSON.parse(await read(join(old, "registry.json")));
  const legacy = items.find(item => item.name === name);
  const css = postcss.parse(await read(join(app, entry)));
  const original = postcss.parse(nova);
  const aliases = original.nodes.find(node => node.name === "theme").nodes;
  for (const rule of [...css.nodes]) {
    if (rule.name === "import" && Object.hasOwn(legacy.css, `@import ${rule.params.replaceAll("'", '"')}`)) rule.remove();
    if (rule.name === "custom-variant" && rule.params === "dark (&:is(.dark *))" &&
        !original.nodes.some(node => node.name === "custom-variant")) rule.remove();
  }
  // Only the first inline block received the aliases from this legacy install.
  const inline = css.nodes.find(node => node.name === "theme" && node.params === "inline");
  for (const decl of [...inline.nodes]) {
    if (decl.type !== "decl" || decl.important || legacy.cssVars.theme[decl.prop.slice(2)] !== decl.value) continue;
    const prior = aliases.find(node => node.prop === decl.prop);
    if (prior) decl.value = prior.value;
    else decl.remove();
  }

  const files = legacy.files.filter(file => file.path.endsWith(".css"));
  const paths = [];
  let additions = "";
  for (const { path, target } of files) {
    const installed = join(app, target.slice(2));
    const previousCss = await read(join(old, path));
    const actual = await read(installed);
    // Only the reviewed append in fields.css can move into the app entry.
    assert.ok(actual === previousCss || (path === "theme/css/fields.css" && actual === previousCss + localRule),
      `Review local edits in ${target}`);
    additions += actual.slice(previousCss.length);
    paths.push(installed);
  }
  // The new item replaces the project notice. Keep the backup and both third-party notices.
  const notice = join(app, projectNotice);
  assert.equal(await read(notice), await read(join(old, "LICENSE")), `Review local edits in ${projectNotice}`);
  paths.push(notice);
  await put(app, entry, css.toString() + additions);
  for (const path of paths) await rm(path);
}

const layouts = [
  ["theme", "src/index.css", "src/", "components"],
  ["theme", "app/globals.css", "", "components"],
  ["theme-src-app", "src/app/globals.css", "src/", "shared/widgets"],
];

for (const [name, entry, prefix, components] of layouts) {
  test(`${name} at ${entry} migrates to a clean fluent install and rolls back`, async t => {
    const temp = await mkdtemp(join(tmpdir(), "fluent-upgrade-"));
    t.after(() => rm(temp, { recursive: true, force: true }));
    const old = join(temp, "old");
    const next = join(temp, "next");
    await mkdir(old);
    const input = execFileSync("git", ["archive", previous, "registry.json", "theme", "LICENSE"], { cwd: root });
    execFileSync("tar", ["-x", "-C", old, "-f", "-"], { input });
    await cp(join(root, "registry.json"), join(next, "registry.json"));
    const [item] = JSON.parse(await read(join(next, "registry.json"))).items;
    for (const { path } of item.files) await cp(join(root, path), join(next, path));

    const app = join(temp, "app");
    const clean = join(temp, "clean");
    const backup = join(temp, "backup");
    const provider = `${prefix}${components}/fluent/FluentSectionProvider.tsx`;
    const button = `${prefix}${components}/ui/button.tsx`;
    const aliases = { components: `@/${components}`, utils: "@/lib/utils", ui: `@/${components}/ui` };
    await put(app, "components.json", JSON.stringify({
      style: "base-nova", rsc: entry.includes("app/"), tsx: true, aliases,
      tailwind: { config: "", css: entry, baseColor: "neutral", cssVariables: true },
    }));
    await put(app, "tsconfig.json", JSON.stringify({ compilerOptions: { paths: { "@/*": [`./${prefix}*`] } } }));
    await put(app, "package.json", JSON.stringify({ private: true, dependencies: {
      react: "19.2.3", tailwindcss: "4.3.5", "@fluentui/react-components": "9.75.3", "@base-ui/react": "1.9.0",
    } }));
    await put(app, button, 'export const Button = () => <button className="bg-brand" />');
    await put(app, join(dirname(entry), "base.css"), await read(join(fixture, "base.css")));
    await put(app, entry, nova);
    await cp(app, clean, { recursive: true });

    install(app, old, name);
    const installed = await read(join(app, entry));
    const legacyPath = relative(dirname(entry), join(styles, "tailwind.css")).replaceAll("\\", "/");
    const legacyImport = `@import "${legacyPath}";`;
    assert.ok(installed.includes(legacyImport));
    assert.match(installed, /--color-primary: var\(--primary\)/);
    assert.match(installed, /--radius-lg: var\(--nova-radius-lg/);
    const customize = css => css.trimEnd().replace(/--radius-lg:[^;]+;/, localAlias) + localCss;
    const formatted = name === "theme-src-app" ? installed.replace(legacyImport, `@import '${legacyPath}';`) : installed;
    await put(app, entry, customize(formatted));
    await put(app, provider, localProvider + await read(join(app, provider)));
    const fields = join(styles, "fields.css");
    await put(app, fields, await read(join(app, fields)) + localRule);
    const before = await snapshot(app);
    await cp(app, backup, { recursive: true });

    await t.test("unreviewed changes to legacy CSS or the project notice stop cleanup before any writes", async () => {
      for (const [path, edit] of [[fields, ".unreviewed { color: red; }\n"], [projectNotice, "Local notice\n"]]) {
        await put(app, path, edit + before[path]);
        const edited = await snapshot(app);
        await assert.rejects(removeLegacy(app, entry, old, name),
          error => error.message.includes("Review local edits") && error.message.includes(path));
        assert.deepEqual(await snapshot(app), edited);
        await put(app, path, before[path]);
      }
    });

    await put(clean, entry, customize(nova) + localRule);
    install(clean, next);
    await put(clean, provider, localProvider + await read(join(clean, provider)));

    await removeLegacy(app, entry, old, name);
    install(app, next);
    const upgraded = await snapshot(app);
    assert.equal(upgraded[projectNotice], await read(join(next, "LICENSE")));
    assert.doesNotMatch(upgraded[entry], /shadcn-ui-fluent\/tailwind\.css/);
    const inline = postcss.parse(upgraded[entry]).nodes.find(node => node.name === "theme" && node.params === "inline");
    assert.doesNotMatch(inline.toString(), /--nova-/);
    assert.match(upgraded[entry], /--primary: var\(--colorBrandBackground\)/);
    assert.ok(upgraded[entry].includes("--color-primary: #abcdef"));
    assert.ok(upgraded[entry].includes(localAlias));
    assert.ok(upgraded[entry].includes(localCss));
    assert.ok(upgraded[entry].includes(localRule));
    for (const path of [provider, button, "package.json", "components.json", "tsconfig.json"]) {
      assert.equal(upgraded[path], before[path], path);
    }
    assert.deepEqual(upgraded, await snapshot(clean));

    await rm(app, { recursive: true });
    await cp(backup, app, { recursive: true });
    assert.deepEqual(await snapshot(app), before);
  });
}
