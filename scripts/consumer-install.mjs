import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import postcss from "postcss";
import { installArchive, packArchive, verifiedArchive } from "./archive-install.mjs";

export const workspace = resolve(import.meta.dirname, "..");
export const routes = ["src/index.css", "app/globals.css", "src/app/globals.css", "archive"];
const { revisions: { previous }, inline } = JSON.parse(await readFile(
  new URL("./fixtures/fluent-contract.json", import.meta.url), "utf8"));
const publicExport = "@apvee/shadcn-ui-fluent/tailwind.css";
const managed = "styles/shadcn-ui-fluent";
const read = path => readFile(path, "utf8");
const manifest = async path => JSON.parse(await read(path));

async function extractPrevious(dir) {
  const tree = join(dir, "previous");
  await mkdir(tree);
  execFileSync("git", ["cat-file", "-e", previous + "^{commit}"], { cwd: workspace });
  const input = execFileSync("git", ["archive", previous, "theme", "registry.json", "LICENSE"],
    { cwd: workspace, maxBuffer: 8 * 1024 * 1024 });
  execFileSync("tar", ["-x", "-C", tree, "-f", "-"], { input });
  assert.equal((await manifest(join(tree, "theme/package.json"))).version, "0.9.0");
  return tree;
}

async function setup(root, entry, archive) {
  const file = relative(root, entry);
  const inputs = {
    "tsconfig.json": { compilerOptions: { paths: { "@/*": ["./*"] }, jsx: "react-jsx" } },
    "components.json": {
      style: "base-nova", rsc: file.includes("app/"), tsx: true,
      tailwind: { config: "", css: file, baseColor: "neutral", cssVariables: true },
      aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui" },
    },
  };
  await mkdir(dirname(entry), { recursive: true });
  for (const [path, data] of Object.entries(inputs)) await writeFile(join(root, path), JSON.stringify(data));
  await writeFile(join(root, "package.json"), JSON.stringify({
    private: true, type: "module", ...(!archive && { dependencies: {
      tailwindcss: "4.3.5", "@fluentui/react-components": "9.75.3", "@base-ui/react": "1.9.0",
    } }),
  }));

  const foundation = postcss.parse(await read(join(workspace, "playground/src/index.css")));
  foundation.walkAtRules("import", rule => {
    if (!archive && rule.params.includes(publicExport)) rule.remove();
    else if (rule.params.startsWith('"tailwindcss"')) rule.params = '"tailwindcss" source(none)';
  });
  foundation.walkAtRules("source", rule => rule.remove());
  foundation.append(`@theme inline {
    --color-local: #123456;
    ${archive ? "" : "--color-primary: #abcdef; --radius-lg: 21px;"}
  }`);
  await writeFile(entry, foundation.toString());
  return async () => {
    for (const [path, data] of Object.entries(inputs)) assert.deepEqual(await manifest(join(root, path)), data);
    const ast = postcss.parse(await read(entry));
    const rules = css => css.nodes.filter(node => node.type === "rule" || node.name === "layer").map(String);
    assert.deepEqual(rules(ast), rules(foundation));
    const imports = ast.nodes.filter(node => node.name === "import").map(node => node.params);
    const theme = archive ? publicExport : relative(dirname(entry), join(root, managed, "tailwind.css"));
    assert.deepEqual(imports, ['"tailwindcss" source(none)', '"tw-animate-css"', '"shadcn/tailwind.css"',
      '"@fontsource-variable/geist"', `"${theme}"`]);
  };
}

export async function verifyAliases({ route, entry, resolvedTheme }) {
  assert.equal(Object.keys(inline).length, 53);
  const readBlocks = async path => {
    const blocks = [];
    postcss.parse(await read(path)).walkAtRules("theme", rule => {
      const pairs = [];
      rule.walkDecls(/^--/, ({ prop, value }) => {
        const key = prop.slice(2);
        if (key.endsWith("*") && Object.keys(inline).some(name => name.startsWith(key.slice(0, -1)))) {
          assert.fail(`Managed namespace reset: ${prop}`);
        }
        pairs.push([key, value]);
      });
      if (rule.params === "inline") blocks.push(pairs);
      else for (const [key] of pairs) assert.ok(!Object.hasOwn(inline, key), key);
    });
    return blocks;
  };
  const expected = Object.entries(inline).sort();
  const app = await readBlocks(entry);
  assert.deepEqual(app.shift()?.sort(), [["color-local", "#123456"], ...(route === "archive" ? [] : expected)].sort());
  for (const [key] of app.flat()) assert.ok(!Object.hasOwn(inline, key), key);
  const installed = await readBlocks(resolvedTheme);
  const ast = postcss.parse(await read(resolvedTheme));
  for (const { name, params } of ast.nodes) {
    if (name === "import") installed.push(...await readBlocks(join(dirname(resolvedTheme), JSON.parse(params))));
  }
  assert.deepEqual(installed.flat().sort(), expected);
}

export function addRegistry(app, tree, overwrite = false) {
  const name = app.route === "src/app/globals.css" ? "theme-src-app" : "theme";
  const revision = tree === workspace ? "a".repeat(40) : previous;
  execFileSync(process.execPath, [
    "--import", new URL("./github-fixture.mjs", import.meta.url).href,
    join(workspace, "node_modules/shadcn/dist/index.js"), "add",
    app.built && tree === workspace
      ? join(workspace, "dist/registry", name + ".json")
      : `apvee/shadcn-ui-fluent/${name}#${revision}`,
    "-y", ...(overwrite ? ["--overwrite"] : []),
  ], {
    cwd: app.root, stdio: "pipe",
    env: { ...process.env, npm_config_offline: "true", npm_config_update_notifier: "false", REGISTRY_URL: "https://ui.shadcn.com/r",
      FLUENT_FIXTURE_ROOT: tree, FLUENT_FIXTURE_REVISION: revision },
  });
}

async function install(app, tree) {
  if (app.route === "archive") {
    assert.equal(await installArchive(tree, app.root, { archive: app.archive }), app.resolvedTheme);
  } else {
    const { items } = await manifest(join(tree, "registry.json"));
    const { files } = items.find(item => item.name === (app.route === "src/app/globals.css" ? "theme-src-app" : "theme"));
    assert.equal(files.length, tree === workspace ? 17 : 13);
    const upgrade = tree === workspace && app.origin !== "fresh";
    if (upgrade) {
      addRegistry(app, tree);
      let stale = false;
      for (const { path, target } of files.filter(file => file.path.endsWith(".css"))) {
        const installed = await read(join(app.root, managed, basename(path)));
        assert.equal(installed, await read(join(app.previous.root, managed, basename(path))), target);
        if (installed !== await read(join(tree, path))) stale = true;
      }
      assert.ok(stale, "Expected stale CSS before overwrite");
    }
    addRegistry(app, tree, upgrade);
    for (const { path, target } of files) {
      const folder = path.startsWith("theme/src/") ? "components/fluent" : managed;
      assert.equal(await read(join(app.root, folder, basename(path))), await read(join(tree, path)), target);
    }
  }
  assert.equal(await realpath(app.resolvedTheme), app.resolvedTheme);
}

export async function withInstalledTheme(route, origin, inspect, { built = false } = {}) {
  assert.ok(routes.includes(route) && ["fresh", "v0.9.0"].includes(origin));
  const temp = await mkdtemp(join(await realpath(tmpdir()), "fluent-app-"));
  const archive = route === "archive";
  function fixture(root) {
    const entry = join(root, archive ? "src/index.css" : route);
    const resolvedTheme = join(root, archive ? "node_modules/@apvee/shadcn-ui-fluent/css" : managed, "tailwind.css");
    return { root, entry, resolvedTheme, route, origin, built };
  }
  const app = fixture(join(temp, "app"));
  try {
    const checkApp = await setup(app.root, app.entry, archive);
    if (origin !== "fresh") {
      await install(app, await extractPrevious(temp));
      await checkApp();
      app.previous = fixture(join(temp, "rollback"));
      await cp(app.root, app.previous.root, { recursive: true });
    }
    if (archive) app.archive = await verifiedArchive(workspace) ?? await packArchive(workspace, temp);
    await install(app, workspace);
    await checkApp();
    await verifyAliases(app);
    const once = await read(app.entry);
    await install({ ...app, origin: "fresh" }, workspace);
    assert.equal(await read(app.entry), once);
    await checkApp();
    await inspect(app);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
