import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { transform } from "lightningcss";
import postcss from "postcss";
import selectors from "postcss-selector-parser";

const marker = "[data-apvee-section]";
const roots = new Set([":root", ":host", "html"]);
const identifier = /^[a-zA-Z][a-zA-Z0-9_-]*$/;

// An implicit descendant selector inside @scope cannot select the scope root.
const anchor = selectors(tree => {
  // Tailwind and Vite may emit an ancestor fallback (and a language
  // fallback) for :dir(). Neither respects a nested opposite direction.
  tree.walkPseudos(node => {
    if (node.value !== ":is" && node.value !== ":where") return;
    const alternatives = node.nodes.map(part => part.toString().trim().replaceAll('"', ""));
    if (alternatives.length === 3 && alternatives[0].startsWith(":is(:lang(")) alternatives.shift();
    const dir = alternatives[0]?.match(/^\[dir=(rtl|ltr)\]$/)?.[1];
    if (dir && alternatives.length === 2 && alternatives[1] === alternatives[0] + " *") {
      node.replaceWith(selectors().astSync(`${node.value}(:dir(${dir}))`).first.first);
    }
  });
  tree.walkClasses(node => {
    if (node.value === "fluent") node.replaceWith(selectors.pseudo({ value: ":scope" }));
    if (node.value === "dark" && node.prev()?.value !== ":scope") {
      throw new Error("Unsupported dark selector. Compile with @custom-variant dark (&:is(:scope.dark *))");
    }
  });
  tree.walkAttributes(node => {
    if (node.attribute === "data-apvee-section") node.replaceWith(selectors.pseudo({ value: ":scope" }));
  });
});

// Parsed animations expose CustomIdent. Shorthands with var() and Tailwind
// --animate-* values expose tokens. Keep unrelated names (e.g. grid areas).
function references(names, properties) {
  let animation = false;
  return {
    DashedIdent: name => properties.get(name),
    Declaration(decl) {
      const key = decl.property === "unparsed" ? decl.value.propertyId.property : decl.property;
      animation = key === "animation" || key === "animation-name" ||
        (key === "custom" && decl.value.name.startsWith("--animate-"));
    },
    DeclarationExit() { animation = false; },
    CustomIdent(name) {
      if (animation) return names.get(name);
    },
    Token: {
      ident({ value }) {
        if (animation && names.has(value)) return { raw: names.get(value) };
      },
    },
  };
}

/** Transform one compiled Tailwind section entry before hashing and delivery. */
export function scopeSection(source, namespace) {
  if (!namespace || !identifier.test(namespace)) throw new Error("Expected an ASCII CSS namespace starting with a letter");
  const input = postcss.parse(source);
  const output = postcss.root();
  const names = new Map();
  const properties = new Map();
  input.walkAtRules(rule => {
    if (["media", "container", "supports"].includes(rule.name)) return;
    if (rule.name === "layer") {
      const layers = postcss.list.comma(rule.params);
      if (!layers.length || !layers.every(name => identifier.test(name))) throw rule.error("Unsupported layer name");
      rule.params = layers.map(name => namespace + "-" + name).join(",");
      return;
    }
    // @scope cannot isolate registrations. Reject other global effects,
    // including imports, fonts and conditional global definitions.
    if (rule.parent !== input) throw rule.error("Unsupported nested @" + rule.name);
    if (rule.name === "keyframes" && identifier.test(rule.params)) {
      names.set(rule.params, namespace + "-" + rule.params);
      rule.params = names.get(rule.params);
    } else if (rule.name === "property" && /^--[\w-]+$/.test(rule.params)) {
      properties.set(rule.params, "--" + namespace + "-" + rule.params.slice(2));
    } else throw rule.error("Unsupported @" + rule.name);
    output.append(rule.clone());
    rule.remove();
  });
  input.walkRules(rule => {
    if (rule.selectors.some(name => roots.has(name))) {
      if (!rule.selectors.every(name => roots.has(name))) throw rule.error("Unsupported mixed root selector");
      rule.selector = ":scope";
    } else if (/\.fluent|\.dark|data-apvee-section|\[dir=/.test(rule.selector)) {
      rule.selector = anchor.processSync(rule.selector);
    }
  });
  const scope = postcss.atRule({ name: "scope", params: `(${marker}) to (${marker})` });
  output.append(scope.append(input));
  const result = transform({
    filename: "section.css",
    code: Buffer.from(output.toString()),
    minify: true,
    visitor: references(names, properties),
  });
  if (result.warnings.length) throw new Error(result.warnings.map(warning => warning.message).join("\n"));
  return result.code.toString();
}

if (import.meta.main) {
  const [input, output, namespace] = process.argv.slice(2);
  if (!namespace || process.argv.length !== 5 || resolve(input) === resolve(output)) {
    throw new Error("Usage: node scripts/scope-section.mjs <compiled.css> <separate-output.css> <namespace>");
  }
  await writeFile(output, scopeSection(await readFile(input, "utf8"), namespace));
}
