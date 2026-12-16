import ts from "typescript";
import type { Plugin } from "vite";
import { snippetBuilder } from "./example-snippet.ts";

type Range = { start: number; end: number; snippet: string; needsHelpers: boolean };

// Use the original TSX, before JSX compilation or minification. Line numbers are one-based.
export function indexSource(code: string) {
  const file = ts.createSourceFile("example.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const line = (position: number) => file.getLineAndCharacterOfPosition(position).line + 1;
  const snippet = snippetBuilder(file);
  const range = (node: ts.Node, fn: ts.FunctionDeclaration, call?: ts.JsxElement) => ({
    start: line(node.getStart()), end: line(node.end), ...snippet(fn, call),
  });
  const examples: Record<string, Range> = Object.create(null);
  let fallback: Range | undefined;

  for (const fn of file.statements.filter(ts.isFunctionDeclaration)) {
    const calls: ts.JsxElement[] = [];
    function visit(node: ts.Node) {
      if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "Example") calls.push(node);
      ts.forEachChild(node, visit);
    }
    visit(fn);
    for (const call of calls) {
      const title = call.openingElement.attributes.properties.find(
        attr => ts.isJsxAttribute(attr) && attr.name.getText() === "title"
      );
      const value = title && ts.isJsxAttribute(title) && title.initializer;
      if (value && ts.isStringLiteral(value)) {
        if (examples[value.text]) throw new Error("Duplicate example title: " + value.text);
        examples[value.text] = range(calls.length === 1 ? fn : call, fn, call);
      } else {
        // Several rendered variants can come from the same map expression.
        if (fallback) throw new Error("Ambiguous dynamic example");
        fallback = range(fn, fn, call);
      }
    }
  }

  if (!fallback && !Object.keys(examples).length) {
    const exported = file.statements.filter(ts.isFunctionDeclaration).filter(
      fn => fn.modifiers?.some(mod => mod.kind === ts.SyntaxKind.ExportKeyword)
    );
    if (exported.length === 1) fallback = range(exported[0], exported[0]);
  }
  return { code, examples, fallback };
}

// Vite owns the dependency graph and invalidates the source together with the live demo.
export function exampleSources(): Plugin {
  return {
    name: "playground-example-sources",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes(".tsx?example-source")) return;
      return { code: "export default " + JSON.stringify(indexSource(code)), map: null };
    },
  };
}
