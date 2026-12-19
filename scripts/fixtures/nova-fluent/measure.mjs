import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";

const require = createRequire(resolve("playground/package.json"));
const { build } = require("vite");
const tailwind = require("@tailwindcss/vite").default;
const fixture = import.meta.dirname;
const six = ["button", "input", "checkbox", "switch", "dialog", "popover"];

export async function prepare(root) {
  // Historical sheets only enter this isolated benchmark.
  execFileSync("tar", ["-xf", "-", "-C", root], {
    input: execFileSync("git", ["archive", "36870754c8da05238bc986f94c9cc7a704b85cce", "theme/css"]),
  });
  for (const name of ["nova", "base", "main", "fluent"]) {
    await copyFile(join(fixture, name + ".css"), join(root, name + ".css"));
  }
  const config = structuredClone(require("./components.json"));
  config.tailwind.css = "fluent.css";
  await writeFile(join(root, "components.json"), JSON.stringify(config));
  await writeFile(join(root, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }));
  await writeFile(join(root, "package.json"), JSON.stringify({ private: true, dependencies: require("./package.json").dependencies }));
  execFileSync(process.execPath, [
    "--import", resolve("scripts/github-fixture.mjs"), resolve("node_modules/shadcn/dist/index.js"),
    "add", "apvee/shadcn-ui-fluent/fluent#" + "a".repeat(40), "-y",
  ], { cwd: root, env: { ...process.env, npm_config_offline: "true" }, stdio: "pipe" });
}

export async function compile(root, kind, sources) {
  const entry = join(root, "scan.css");
  const directives = sources.map(path => `@source "${relative(root, path)}";`);
  await writeFile(entry, [`@import "./${kind}.css";`, ...directives].join("\n"));
  const result = await build({
    root, configFile: false, plugins: [tailwind()], logLevel: "error",
    build: { write: false, minify: true, cssMinify: true, rolldownOptions: { input: entry } },
  });
  return String((result[0] ?? result).output.find(file => file.fileName.endsWith(".css")).source);
}

export async function measure(directory, all) {
  const scans = {
    none: [], button: ["button"], six,
    form: [...six, "input-group", "textarea", "card", "tabs", "badge"],
    extra: ["calendar", "input", "button", "card", "dropdown-menu", "alert", "progress", "select", "table", "switch", "checkbox"],
    all,
  };
  const csv = await readFile("docs/nova-fluent/baseline/riduzione-main.csv", "utf8");
  const baseline = csv.split("\n").filter(line => line.includes(";Tema finale;")).map(line => Number(line.split(";")[3]));
  assert.equal(baseline.length, Object.keys(scans).length);
  const root = await mkdtemp(resolve("playground/.nova-"));
  const data = {};
  try {
    await prepare(root);
    for (const [scan, files] of Object.entries(scans)) {
      const row = data[scan] = {};
      const sources = ["theme/src", ...files.map(name => `playground/src/components/ui/${name}.tsx`)];
      if (scan === "extra") sources.push(join(fixture, "deadlines.tsx"));
      for (const kind of ["nova", "main", "fluent"]) {
        const css = await compile(root, kind, sources);
        await writeFile(join(directory, kind + "-" + scan + ".css"), css);
        row[kind] = { min: Buffer.byteLength(css), gzip: gzipSync(css).length, brotli: brotliCompressSync(css).length };
        if (kind === "fluent") {
          assert.ok(css.includes("data-slot=input"), "Static field rules missing");
          // Even Button requests dark:border-input. Only the empty scan omits this utility.
          assert.equal(css.includes("border-block-end-color:var(--nova-field-stroke-bottom)"), scan !== "none", scan);
        }
      }
      row.delta = row.fluent.gzip - row.nova.gzip;
      row.sincePrototype = row.fluent.gzip - baseline.shift();
      console.log(scan, row, row.delta > 3000 ? "Over 3000 B" : "");
    }
    const cases = ["theme/src", "playground/src/components/ui", join(fixture, "overrides.tsx")];
    for (const kind of ["nova", "fluent"]) {
      await writeFile(join(directory, kind + "-cases.css"), await compile(root, kind, cases));
    }
    return data;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
