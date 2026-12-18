import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const playground = resolve(import.meta.dirname, "../../../playground");
const require = createRequire(join(playground, "package.json"));
const { build } = require("vite");
const tailwind = require("@tailwindcss/vite").default;
export const out = resolve(playground, "../dist/section");

// Compile the fixture as a Playground entry without writing to Playground sources.
export async function compile() {
  const source = join(playground, "src");
  const files = new Map([
    [join(source, "section.tsx"), "main.tsx"],
    [join(source, "section.css"), "section.css"],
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
        if (files.has(id)) return readFile(join(import.meta.dirname, files.get(id)), "utf8");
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
