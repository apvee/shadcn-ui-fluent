import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import ts from "typescript";

test("the only unused declaration is the original React import in Scroll Area", () => {
  const root = resolve(import.meta.dirname, "../..");
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, "tsconfig.json"), {
    noEmit: true, noUnusedLocals: true, noUnusedParameters: true,
  }, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: error => assert.fail(ts.flattenDiagnosticMessageText(error.messageText, "\n")),
  });
  const program = ts.createProgram(config.fileNames, config.options);
  const diagnostics = [...config.errors, ...ts.getPreEmitDiagnostics(program)];

  // Keep the installed component byte-identical. Drop this exception when shadcn removes the import.
  const scrollArea = resolve(root, "src/components/ui/scroll-area.tsx");
  const unexpected = diagnostics.filter(({ code, file, start, length }) =>
    code !== 6133 || !file || resolve(file.fileName) !== scrollArea ||
    file.text.slice(start, start + length) !== 'import * as React from "react"'
  );
  assert.equal(unexpected.length, 0, ts.formatDiagnostics(unexpected, {
    getCanonicalFileName: name => name, getCurrentDirectory: () => root, getNewLine: () => "\n",
  }));
  assert.equal(diagnostics.length, 1, "The Scroll Area exception is stale. Remove it and require zero diagnostics.");
});
