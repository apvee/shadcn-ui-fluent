import { lstatSync } from "node:fs";
import { readFile, realpath, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import satisfies from "semver/functions/satisfies.js";
import postcss from "postcss";

const root = new URL("../", import.meta.url);
const registry = JSON.parse(await readFile(new URL("registry.json", root), "utf8"));
const { files, cssVars: { theme } } = registry.items.find(item => item.name === "theme");

async function checkFiles(directory, providers) {
  const differences = [];
  const legacy = [];
  let count = 0;
  for (const { path, target } of files) {
    const provider = target.startsWith("@components/");
    if (provider && !providers) continue;
    count++;
    const name = basename(target);
    if (provider && lstatSync(join(directory, name), { throwIfNoEntry: false })) {
      legacy.push(`Legacy: ${name}`);
    }
    const expected = await readFile(new URL(path, root));
    try {
      const actual = await readFile(join(provider ? providers : directory, name));
      if (!expected.equals(actual)) differences.push(`Different: ${name}`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      differences.push(`Missing: ${name}`);
    }
  }
  if (legacy.length) {
    differences.push(...legacy,
      `Compare old files in ${directory} with ${providers}. Preserve local changes, update imports and remove only unused old copies.`);
  }
  if (differences.length) {
    const locations = providers ? `${directory} and ${providers}` : directory;
    throw new Error(`Review ${locations} before replacing any local changes.\n${differences.join("\n")}`);
  }
  const scope = providers ? "managed files" : "CSS and license files";
  console.log(`All ${count} ${scope} match this checkout.`);
}

// A formatter can change quote style and wrap long values. Preserve whitespace
// inside strings and between separate CSS tokens.
function normalize(value) {
  return value.trim().split(/("[^"]*"|'[^']*')/).map((part, index) => index % 2
    ? JSON.stringify(part.slice(1, -1))
    : part.replace(/\s+/g, " ").replace(/ *, */g, ",").replace(/\( | \)/g, token => token.trim())
  ).join("");
}

function checkAliases(ast) {
  const names = Object.keys(theme);
  const seen = new Set();
  // shadcn writes all managed aliases to the first inline block on reinstall.
  const first = ast.nodes.find(node => node.type === "atrule" && node.name === "theme" && node.params === "inline");
  ast.walkAtRules("theme", rule => {
    rule.walkDecls(/^--/, decl => {
      const key = decl.prop.slice(2);
      if (key.endsWith("*") && names.some(name => name.startsWith(key.slice(0, -1)))) {
        throw new Error(`Review managed namespace reset ${decl.prop}.`);
      }
      if (!Object.hasOwn(theme, key)) return;
      if (rule !== first || decl.parent !== rule || decl.important ||
          seen.has(key) || normalize(decl.value) !== normalize(theme[key])) {
        throw new Error(`Keep one mapping in the first top-level @theme inline block for ${decl.prop}: ${theme[key]}`);
      }
      seen.add(key);
    });
  });
  const missing = names.filter(key => !seen.has(key));
  if (missing.length) throw new Error(`Missing @theme inline aliases: --${missing.join(", --")}`);
}

function checkImports(ast, entry, target, fix) {
  const path = relative(dirname(entry), target).split(sep).join("/");
  const canonical = JSON.stringify(path.startsWith(".") ? path : "./" + path);
  const guidance = `Keep one theme import after Tailwind, animation and shadcn imports, before other rules.\n@import ${canonical};`;
  const imports = [];
  let tailwind = false;
  const firstRule = ast.nodes.find(node => node.type !== "comment" &&
    !(node.type === "atrule" && !node.nodes && ["charset", "layer", "import"].includes(node.name)));

  ast.walkAtRules(/^import$/i, rule => {
    const match = /^(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s)]+))/i.exec(rule.params);
    if (!match) return;
    const source = match[1] ?? match[2] ?? match[3];
    if (rule.parent === ast && ["tailwindcss", "tw-animate-css", "shadcn/tailwind.css"].includes(source)) {
      if (imports.length) throw new Error(guidance);
      if (source === "tailwindcss") tailwind = true;
    }
    if (source === "@apvee/shadcn-ui-fluent/tailwind.css") throw new Error("Review mixed package and registry imports. " + guidance);
    const file = source.split(/[?#]/)[0];
    if (resolve(dirname(entry), file) !== target) {
      if (file.endsWith("/styles/shadcn-ui-fluent/tailwind.css")) throw new Error(guidance);
      return;
    }
    const plain = rule.name === "import" && !rule.nodes && source.startsWith(".") &&
      [`"${source}"`, `'${source}'`].includes(rule.params) && !/[?#]/.test(source) && !rule.toString().includes("/*");
    if (!plain || !tailwind || rule.parent !== ast || (firstRule && ast.index(rule) > ast.index(firstRule))) {
      throw new Error(`Review import at line ${rule.source.start.line}. ${guidance}`);
    }
    imports.push(rule);
  });
  if (!imports.length) throw new Error(guidance);
  if (imports.length === 1 && imports[0].params === canonical) return false;
  if (!fix) {
    const issue = imports.length > 1 ? `Found ${imports.length} imports.` : "Reinstall may duplicate this import.";
    throw new Error(`${issue} ${guidance}\nReview the stylesheet and rerun with --fix-import.`);
  }
  imports[0].params = canonical;
  for (const duplicate of imports.slice(1)) duplicate.remove();
  return true;
}

// Inspect installed versions without loading consumer code. The CLI keeps
// already-declared dependencies, even when they predate the tested runtime.
async function checkRuntime(app) {
  const { peerDependencies } = JSON.parse(await readFile(new URL("theme/package.json", root), "utf8"));
  for (const [name, range] of Object.entries(peerDependencies)) {
    let manifest;
    try {
      manifest = await readFile(join(app, "node_modules", name, "package.json"), "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      console.warn(`Verify ${name} ${range} separately. No app-local installation found.`);
      continue;
    }
    const { version } = JSON.parse(manifest);
    if (!satisfies(version, range)) throw new Error(`${name} ${version} is outside the supported range ${range}.`);
  }
}

async function checkApp(app, fix) {
  // Use the pinned CLI's local resolver. The info command also fetches the registry index.
  const { getConfig } = await import("@shadcn/registry/internal/get-config");
  const config = await getConfig(app);
  if (!config?.tailwind.css) throw new Error("Set tailwind.css in components.json.");
  const directory = join(app, "styles/shadcn-ui-fluent");
  await checkFiles(directory, join(config.resolvedPaths.components, "fluent"));
  await checkRuntime(app);
  const entry = config.resolvedPaths.tailwindCss;
  if (!entry.startsWith(app + sep) || await realpath(entry) !== entry || !entry.endsWith(".css")) {
    throw new Error("Expected a CSS file inside the app without symlinks.");
  }
  const info = await stat(entry);
  if (!info.isFile() || (fix && info.nlink !== 1)) {
    throw new Error("Expected a regular stylesheet without hard links for repair.");
  }
  const css = await readFile(entry, "utf8");
  const ast = postcss.parse(css, { from: entry });
  checkAliases(ast);
  const repaired = checkImports(ast, entry, join(directory, "tailwind.css"), fix);
  if (repaired) {
    await writeFile(entry, ast.toString());
    console.log(`Repaired the theme import in ${entry}. Review the diff before reinstalling.`);
  }
  console.log(`${entry} has one theme import and ${Object.keys(theme).length} matching inline aliases.`);
}

const args = process.argv.slice(2);
try {
  if (args[0] === "--app" && args[1] && (args.length === 2 || (args.length === 3 && args[2] === "--fix-import"))) {
    await checkApp(await realpath(args[1]), args[2] === "--fix-import");
  } else if (args.length === 1 && args[0] && !args[0].startsWith("--")) {
    await checkFiles(resolve(args[0]));
    console.log("Use --app <app directory> to check providers, runtime versions, the import and inline aliases.");
  } else {
    console.error("Usage: node scripts/check-upgrade.mjs <installed styles/shadcn-ui-fluent directory> | --app <app directory> [--fix-import]");
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
