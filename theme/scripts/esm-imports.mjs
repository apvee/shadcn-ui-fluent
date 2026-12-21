import { readFileSync, writeFileSync } from "node:fs";

// Registry consumers compile TSX with extensionless imports. Native ESM and
// NodeNext declaration consumers need the runtime extension in the package.
for (const name of ["FluentDocumentProvider", "FluentSectionProvider"]) {
  for (const suffix of [".js", ".d.ts"]) {
    const file = new URL(`../dist/${name}${suffix}`, import.meta.url);
    const source = readFileSync(file, "utf8");
    writeFileSync(file, source.replaceAll(/from "\.\/(theme-mode|radius-tokens)"/g, 'from "./$1.js"'));
  }
}
