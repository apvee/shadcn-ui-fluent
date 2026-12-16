import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { indexSource } from "./example-sources.ts";

const root = new URL("../src/demos/", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");

test("an example selects its own function or the relevant JSX when a function renders several", () => {
  const page = indexSource(read("upstream/bubble-example.tsx"));
  const { start, end } = page.examples.Grouped;
  const lines = page.code.split("\n");
  assert.equal(lines[start - 1], "function BubbleGrouped() {");
  assert.equal(lines[end - 1], "}");
  assert.notDeepEqual(page.examples.Grouped, page.examples.Sizes);
  const shared = indexSource(read("CardAppearances.tsx"));
  assert.notDeepEqual(shared.examples["Clickable cards"], shared.examples["Fluent appearances"]);
});

test("dynamic titles share the generating function, duplicate titles in a file fail", () => {
  const chart = indexSource(read("local/extras/chart.tsx"));
  assert.match(chart.code.split("\n")[chart.fallback.start - 1], /function ChartOptions/);
  const demo = '<Example title="Same">ok</Example>';
  assert.throws(() => indexSource('function Page() {return <>' + demo + demo + '</>}'), /Same/);
});

test("catalog files have valid source ranges including cards, frame demos and RTL previews", () => {
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith(".tsx") || file === "documented/language-selector.tsx") continue;
    if (!/^(upstream|audit-upstream|documented|preview\/cards|local\/(pages|extras|cards|sidebar|previews|documented))\/[^/]+$/.test(file)
        && !["CardAppearances.tsx", "FieldAppearances.tsx", "AlertIntents.tsx"].includes(file)) continue;
    const source = indexSource(read(file));
    const ranges = Object.values(source.examples);
    if (source.fallback) ranges.push(source.fallback);
    assert.ok(ranges.length, file);
    for (const { start, end, snippet } of ranges) {
      assert.ok(start >= 1 && end >= start && end <= source.code.split("\n").length, file);
      const parsed = ts.createSourceFile(file, snippet, ts.ScriptTarget.Latest);
      assert.deepEqual(parsed.parseDiagnostics.map(error => error.messageText), [], file);
      assert.doesNotMatch(snippet, /<Example(?:Wrapper)?\b|<IconPlaceholder\b/, file);
    }
  }
});

test("the viewer loads the original file and selected lines through Vite", async t => {
  const { createServer } = await import("vite");
  const server = await createServer({
    cacheDir: "node_modules/.vite-test-sources",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { loadSource } = await server.ssrLoadModule("/src/source/sources.ts");
  for (const [file, title, signature] of [
    ["upstream/bubble-example.tsx", "Grouped", "function BubbleGrouped()"],
    ["local/previews/conversation-rtl.tsx", "RTL", "function Conversation()"],
    ["local/documented/data-table-demo.tsx", "Demo", "function DataTableDemo()"],
  ]) {
    const source = await loadSource(file, title);
    assert.equal(source.code, read(file));
    assert.ok(source.snippet.includes(signature));
    assert.match(source.snippet, /import /);
    assert.doesNotMatch(source.snippet, /<Example\b/);
  }
  await assert.rejects(loadSource("upstream/bubble-example.tsx", "Missing"), /Missing example/);
  await assert.rejects(loadSource("example.tsx", "Grouped"), /Missing demo file/);
});

test("Example includes its dependencies and Lucide icons without the Playground layout", () => {
  const page = indexSource(read("upstream/alert-example.tsx"));
  const basic = page.examples.Basic.snippet;
  assert.match(basic, /import .*AlertDescription.* from "@\/components\/ui\/alert"/);
  assert.match(basic, /export function AlertExample1/);
  assert.doesNotMatch(basic, /AlertAction|AlertExample2|<Example|@\/demos/);
  const icons = page.examples["With Icons"].snippet;
  assert.match(icons, /import .*CircleAlertIcon.* from "lucide-react"/);
  assert.match(icons, /<CircleAlertIcon/);
  assert.doesNotMatch(icons, /IconPlaceholder|tabler=/);
});

test("snippets keep shared helpers, data and dynamic generators without sibling examples", () => {
  const alert = indexSource(read("AlertIntents.tsx")).examples["Fluent intents"].snippet;
  assert.match(alert, /const examples =/);
  assert.match(alert, /import .*InfoFilled/);
  const cards = indexSource(read("CardAppearances.tsx"));
  assert.match(cards.examples["Clickable cards"].snippet, /const appearances =/);
  assert.doesNotMatch(cards.examples["Clickable cards"].snippet, /selectionExamples|Weekly report/);
  assert.match(cards.fallback.snippet, /selectionExamples.map/);
  assert.match(indexSource(read("local/extras/toast.tsx")).examples["Inverted appearance (Fluent)"].snippet, /function InvertedToasts/);
});

test("the selected table keeps shared density controls and no sibling selection state", () => {
  const { snippet } = indexSource(read("local/extras/table.tsx")).examples["Text only"];
  assert.match(snippet, /<TableDensity /);
  assert.doesNotMatch(snippet, /setSelected/);
});

test("unwraps a single element at the original indentation and keeps keys on mapped groups", () => {
  const page = indexSource(read("upstream/alert-example.tsx"));
  assert.match(page.examples.Basic.snippet, /\n    <div [^>]+>\n      <Alert>/);
  const chart = indexSource(read("local/extras/chart.tsx")).fallback.snippet;
  assert.match(chart, /key=\{title\}/);
});

test("the viewer flags Playground imports, including hooks, independently of the example text", () => {
  const block = indexSource(read("upstream/code-block-example.tsx"));
  assert.equal(block.examples["Line Numbers"].needsHelpers, true);
  assert.equal(indexSource(read("upstream/alert-example.tsx")).examples.Basic.needsHelpers, false);
});
