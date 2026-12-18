import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { basename, join, sep } from "node:path";
import { promisify } from "node:util";
import { offlineEnv } from "./archive-install.mjs";

const root = join(import.meta.dirname, "..");
const runtime = ["@fluentui/react-components", "@base-ui/react"];
const json = path => JSON.parse(readFileSync(path, "utf8"));

// Give pnpm real, local package sources from the frozen install. file: copies
// their contents into the fixture's virtual store, unlike link: or a workspace.
function offlinePackages() {
  const overrides = {};
  const versions = {};
  const visited = new Set();
  function visit(parent, name) {
    const require = createRequire(parent);
    const base = require.resolve.paths(name).find(dir => existsSync(join(dir, name, "package.json")));
    const source = realpathSync(join(base, name));
    assert.ok(source.startsWith(join(root, "node_modules") + sep), source);
    const manifest = join(source, "package.json");
    const { dependencies, version } = json(manifest);
    const key = versions[name] && versions[name] !== version ? `${json(parent).name}>${name}` : name;
    overrides[key] = "file:" + source;
    versions[name] ??= version;
    if (visited.has(source)) return;
    visited.add(source);
    for (const dep of Object.keys(dependencies ?? {})) visit(manifest, dep);
  }
  for (const name of ["react", "react-dom", "tailwindcss", "@types/react", "@types/react-dom", "cn", ...runtime]) {
    visit(join(root, "playground/package.json"), name);
  }
  // scheduler is both React DOM's dependency and a Fluent peer. Declare it
  // explicitly so pnpm doesn't try to auto-install a separate registry copy.
  const peers = ["react", "react-dom", "scheduler", "tailwindcss", "@types/react", "@types/react-dom"];
  return { overrides, versions, dependencies: Object.fromEntries(peers.map(name => [name, versions[name]])) };
}

export async function installProviderFixture(dir, registryDir = join(root, "dist/registry")) {
  const { overrides, versions, dependencies } = offlinePackages();
  const file = join(dir, "package.json");
  const config = {
    style: "base-nova", rsc: false, tsx: true,
    tailwind: { config: "", css: "src/index.css", baseColor: "neutral", cssVariables: true },
    aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui" },
  };
  await mkdir(join(dir, "src"));
  const { packageManager } = json(join(root, "package.json"));
  await writeFile(file, JSON.stringify({ private: true, type: "module", packageManager, dependencies, pnpm: { overrides } }));
  await writeFile(join(dir, "pnpm-lock.yaml"), "");
  await writeFile(join(dir, "components.json"), JSON.stringify(config));
  await writeFile(join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }));
  await writeFile(join(dir, "src/index.css"), '@import "tailwindcss";\n');
  const item = await readFile(join(registryDir, "theme.json"));
  let requests = 0;
  const server = createServer((request, response) => {
    if (request.url !== "/theme.json") return response.writeHead(404).end();
    requests++;
    response.writeHead(200, { "Content-Type": "application/json" }).end(item);
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/theme.json`;
    const env = {
      ...process.env, COREPACK_ENABLE_NETWORK: "0", SHADCN_TELEMETRY_DISABLED: "1",
      FLUENT_FIXTURE_URL: url, REGISTRY_URL: "https://ui.shadcn.com/r",
      npm_config_offline: "true", npm_config_ignore_scripts: "true", npm_config_update_notifier: "false",
      npm_config_store_dir: join(dir, "store"), npm_config_package_import_method: "copy",
    };
    await promisify(execFile)(process.execPath, [
      "--import", new URL("./github-fixture.mjs", import.meta.url).href,
      join(root, "node_modules/shadcn/dist/index.js"), "add", url, "-y",
    ], { cwd: dir, env });
  } finally {
    server.close();
  }
  assert.ok(requests > 0);
  // npm checks ranges at the source. The offline fixture uses pnpm file: overrides.
  const { peerDependencies } = json(join(root, "theme/package.json"));
  const peers = Object.entries(peerDependencies).map(([name, range]) => `${name}@${range}`);
  const matches = JSON.parse(execFileSync("npm", ["ls", "--offline", "--depth=0", "--json", ...peers], {
    cwd: join(root, "playground"), env: offlineEnv,
  }));
  for (const name of ["react", "react-dom", ...runtime]) {
    assert.ok(json(file).dependencies[name], `Missing fixture dependency: ${name}`);
    const installed = realpathSync(join(dir, "node_modules", name));
    assert.ok(installed.startsWith(join(dir, "node_modules", ".pnpm") + sep), installed);
    assert.equal(matches.dependencies?.[name]?.version, versions[name], `Expected ${name} ${peerDependencies[name]}`);
    assert.equal(json(join(installed, "package.json")).version, versions[name]);
  }
  for (const { path, content } of JSON.parse(item).files) {
    const folder = path.startsWith("theme/src/") ? "src/components/fluent" : "styles/shadcn-ui-fluent";
    assert.equal(await readFile(join(dir, folder, basename(path)), "utf8"), content);
  }
  console.log("Verified a clean shadcn HTTP install with local Fluent and Base UI packages.");
}

// Copy local sources instead of linking a consumer back to the workspace.
// pnpm can preserve multiple versions through its parent-specific overrides.
// npm resolves the compatible top-level sources with --install-links.
export function consumerManifest(manager) {
  const { overrides, versions, dependencies } = offlinePackages();
  const { packageManager } = json(join(root, "package.json"));
  if (manager === "npm") {
    const sources = Object.entries(overrides).filter(([name]) => !name.includes(">"));
    return { private: true, dependencies: Object.fromEntries(sources) };
  }
  for (const name of ["cn", ...runtime]) dependencies[name] = versions[name];
  return { private: true, packageManager, dependencies, pnpm: { overrides } };
}

export async function checkProviderConsumer(dir) {
  const pkg = "@apvee/shadcn-ui-fluent";
  // Each consumer must supply its own peers, including the provider’s copy.
  const consumer = createRequire(join(dir, "package.json"));
  const provider = createRequire(consumer.resolve(`${pkg}/tailwind.css`));
  for (const name of ["react", "react-dom", ...runtime]) {
    const module = consumer.resolve(name);
    assert.ok(module.startsWith(join(dir, "node_modules") + sep), module);
    assert.equal(provider.resolve(name), module, `Duplicate runtime: ${name}`);
  }
  const code = `
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { webLightTheme } from "@fluentui/react-components";
import { FluentDocumentProvider, FluentSectionProvider } from "${pkg}";
import { FluentDocumentProvider as Document } from "${pkg}/document";
import { FluentSectionProvider as Section } from "${pkg}/section";
assert.equal(FluentDocumentProvider, Document);
assert.equal(FluentSectionProvider, Section);
assert.match(renderToString(createElement(Document, { theme: webLightTheme }, "Ready")), /Ready/);
`;
  execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: dir });
  await writeFile(join(dir, "usage.tsx"), `
import { webLightTheme as theme } from "@fluentui/react-components";
import { FluentDocumentProvider as Document, FluentSectionProvider as Section } from "${pkg}";
import { FluentDocumentProvider as App } from "${pkg}/document";
import { FluentSectionProvider as Widget } from "${pkg}/section";
import { FluentDocumentProvider as RegistryApp } from "@/components/fluent/FluentDocumentProvider";
import { FluentSectionProvider as RegistryWidget } from "@/components/fluent/FluentSectionProvider";

<Document theme={theme}>Document</Document>;
<Section theme={theme}>Section</Section>;
<App theme={theme}>Document</App>;
<Widget theme={theme} idPrefix="demo">Section</Widget>;
<RegistryApp theme={theme}>Document</RegistryApp>;
<RegistryWidget theme={theme} idPrefix="widget">Section</RegistryWidget>;
// @ts-expect-error Document does not accept a section's identifier prefix.
<App theme={theme} idPrefix="invalid">Invalid</App>;
// @ts-expect-error A section requires a complete theme.
<Widget>Invalid</Widget>;
`);
  await cp(join(dir, "../registry/src/components"), join(dir, "src/components"), { recursive: true });
  await cp(join(dir, "../registry/tsconfig.json"), join(dir, "tsconfig.json"));
  execFileSync(process.execPath, [
    join(root, "theme/node_modules/typescript/bin/tsc"), "--noEmit", "--strict", "--skipLibCheck",
    "--target", "es2022", "--module", "esnext", "--moduleResolution", "bundler", "--jsx", "react-jsx", "--project", "tsconfig.json",
  ], { cwd: dir, stdio: "inherit" });
}
