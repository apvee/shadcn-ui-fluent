import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import postcss from "postcss";
import { installedCss } from "../../consumer-install.mjs";

const playground = resolve(import.meta.dirname, "../../../playground");
const require = createRequire(join(playground, "package.json"));
const { build } = require("vite");
const tailwind = require("@tailwindcss/vite").default;
export const out = resolve(playground, "../dist/section");

// Compile the fixture as a Playground entry without writing to Playground sources.
export async function compile() {
  const source = join(playground, "src");
  // Use only the consumer aliases. Global palette and font rules belong to the host.
  const entry = await readFile(join(import.meta.dirname, "section.css"), "utf8");
  const base = postcss.parse(await readFile(join(source, "index.css"), "utf8"));
  const aliases = base.nodes.find(node => node.name === "theme" && node.params === "inline");
  const files = new Map([
    [join(source, "section.tsx"), await readFile(join(import.meta.dirname, "main.tsx"), "utf8")],
    [join(source, "section.css"), await installedCss(entry + aliases.toString())],
  ]);
  const alias = { "@": source };
  if (process.env.SECTION_REACT_ROOT) {
    for (const name of ["react", "react-dom"]) alias[name] = resolve(process.env.SECTION_REACT_ROOT, name);
  }
  const result = await build({
    root: playground,
    configFile: false,
    logLevel: "error",
    resolve: { alias },
    plugins: [{
      name: "section-fixture",
      resolveId(id, importer) {
        if (files.has(id)) return id;
        if (id === "./section.css" && files.has(importer)) return join(source, "section.css");
      },
      load(id) {
        return files.get(id);
      },
    }, tailwind()],
    build: {
      write: false,
      rolldownOptions: {
        input: join(source, "section.tsx"),
        output: {
          entryFileNames: "part.js",
          chunkFileNames: "[name].js",
          codeSplitting: { groups: [{ name: "keyborg", test: /\/keyborg\/dist\// }] },
        },
      },
    },
  });
  const css = result.output.find(item => item.fileName.endsWith(".css"));
  const js = result.output.find(item => item.type === "chunk" && item.isEntry);
  // Both independent entries import the same page-level keyboard tracker.
  const tracker = result.output.find(item => item.fileName === "keyborg.js");
  const url = "data:text/javascript;base64," + Buffer.from(tracker.code).toString("base64");
  return { css: css.source, js: js.code.replace("./keyborg.js", url) };
}

if (import.meta.main) {
  const { css, js } = await compile();
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "compiled.css"), css);
  await writeFile(join(out, "part.js"), js);
}
