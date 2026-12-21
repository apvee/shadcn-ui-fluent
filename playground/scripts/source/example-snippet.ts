import ts from "typescript";

// Bind just this file. The checker distinguishes a local variable from a similarly
// named import without reading node_modules or shipping TypeScript to the browser.
export function snippetBuilder(file: ts.SourceFile) {
  const options = { noResolve: true, noLib: true, types: [], jsx: ts.JsxEmit.ReactJSX };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = name => name === file.fileName ? file : undefined;
  const checker = ts.createProgram([file.fileName], options, host).getTypeChecker();

  return (root: ts.FunctionDeclaration, example?: ts.JsxElement) => {
    const required = new Set<ts.Statement>([root]);
    const imports = new Set<string>();
    const icons = new Set<string>();
    let keyedFragment = false;
    const rendered = new Map<ts.Statement, string>();

    function dependency(node: ts.Identifier) {
      const symbol = ts.isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
      for (const declaration of symbol?.declarations ?? []) {
        let statement: ts.Node = declaration;
        while (statement.parent && statement.parent !== file) statement = statement.parent;
        if (ts.isImportDeclaration(statement)) imports.add(node.text);
        else if (ts.isStatement(statement)) required.add(statement);
      }
    }

    function replacement(node: ts.Node): string | undefined {
      if (ts.isJsxElement(node)) {
        const tag = node.openingElement.tagName.getText();
        if (tag === "Example" || tag === "ExampleWrapper") {
          const children = node.children.filter(child => {
            if (tag !== "ExampleWrapper" || !example) return true;
            // Keep shared controls next to the selected example, but skip sibling demos.
            return (child.pos <= example.pos && child.end >= example.end) ||
              ts.isJsxText(child) || (ts.isJsxElement(child) && child.openingElement.tagName.getText() !== "Example");
          });
          const content = children.filter(child => !ts.isJsxText(child) || child.text.trim());
          const key = node.openingElement.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText() === "key");
          if (key) {
            keyedFragment = true;
            return "<Fragment " + render(key) + ">" + children.map(render).join("") + "</Fragment>";
          }
          if (content.length === 1 && (ts.isJsxElement(content[0]) || ts.isJsxSelfClosingElement(content[0]))) {
            const text = render(content[0]);
            // Avoid changing whitespace inside literal code samples.
            return text.includes("`") || text.includes("<pre") ? text : text.replace(/\n  /g, "\n");
          }
          return "<>" + children.map(render).join("") + "</>";
        }
      }
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText() === "IconPlaceholder") {
        const props = node.attributes.properties;
        const icon = props.find(p => ts.isJsxAttribute(p) && p.name.getText() === "lucide");
        if (icon && ts.isJsxAttribute(icon) && icon.initializer && ts.isStringLiteral(icon.initializer)) {
          const name = icon.initializer.text;
          icons.add(name);
          const attrs = props.filter(p => !ts.isJsxAttribute(p) ||
            !["lucide", "tabler", "hugeicons", "phosphor", "remixicon"].includes(p.name.getText()));
          return "<" + name + attrs.map(p => " " + render(p)).join("") + ' aria-hidden="true" />';
        }
      }
    }

    // Visit identifiers for dependencies, but slice the source only where the JSX changes.
    function render(node: ts.Node): string {
      let start = ts.isJsxText(node) ? node.pos : node.getStart();
      let text = "";
      function visit(child: ts.Node) {
        if (ts.isIdentifier(child)) return dependency(child);
        if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
          const value = replacement(child);
          if (value !== undefined) {
            text += file.text.slice(start, child.getStart()) + value;
            start = child.end;
            return;
          }
        }
        ts.forEachChild(child, visit);
      }
      visit(node);
      return text + file.text.slice(start, node.end);
    }

    // Iterating the Set also visits newly discovered helpers, once each.
    for (const statement of required) {
      const prefix = statement === root && !root.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword) ? "export " : "";
      rendered.set(statement, prefix + render(statement));
    }
    const header: string[] = [];
    const body: string[] = [];
    for (const statement of file.statements) {
      if (rendered.has(statement)) body.push(rendered.get(statement)!);
      if (ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression) &&
          statement.expression.text === "use client") header.push(statement.getText());
      if (!ts.isImportDeclaration(statement)) continue;
      const clause = statement.importClause;
      if (!clause) {
        header.push(statement.getText());
        continue;
      }
      const parts: string[] = [];
      if (clause.name && imports.has(clause.name.text)) parts.push(clause.name.text);
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings) && imports.has(bindings.name.text)) parts.push(bindings.getText());
      if (bindings && ts.isNamedImports(bindings)) {
        const names = bindings.elements.filter(n => imports.has(n.name.text)).map(n => n.getText());
        if (names.length) parts.push("{ " + names.join(", ") + " }");
      }
      if (parts.length) header.push(`import ${clause.phaseModifier === ts.SyntaxKind.TypeKeyword ? "type " : ""}${parts.join(", ")} from ${statement.moduleSpecifier.getText()};`);
    }
    const extraIcons = [...icons].filter(icon => !imports.has(icon));
    if (keyedFragment) header.push('import { Fragment } from "react";');
    if (extraIcons.length) header.push(`import { ${extraIcons.join(", ")} } from "lucide-react";`);
    const needsHelpers = header.some(line => /(?:from|import) ["'](@\/(?!components\/ui\/)|\.)/.test(line));
    return { snippet: [header.join("\n"), ...body].filter(Boolean).join("\n\n"), needsHelpers };
  };
}
