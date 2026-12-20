import { lazy, use, type ComponentType } from "react";
import { SourceFile } from "@/source/context";
import manifest from "./audit-upstream/manifest.json";
import { indexDemos, type ComponentName } from "./catalog";
import { DocumentedRtl } from "./DocumentedRtl";
import { Example, ExampleWrapper } from "./example";

type Demo = { default: ComponentType };

function lazyDemos(files: Record<string, () => Promise<Demo>>, suffix: ".tsx" | "-example.tsx" = ".tsx") {
  const demos = new Map<string, () => Promise<{ Demo: ComponentType; file: string }>>();
  for (const [name, path] of indexDemos(Object.keys(files), suffix)) {
    demos.set(name, async () => ({ Demo: (await files[path]()).default, file: path.slice(2) }));
  }
  return demos;
}

const pages = lazyDemos(import.meta.glob<Demo>(["./upstream/*.tsx", "./local/pages/*.tsx"]), "-example.tsx");
const previews = lazyDemos(import.meta.glob<Demo>(["./audit-upstream/*.tsx", "./local/previews/*.tsx"]));
const extras = lazyDemos(import.meta.glob<Demo>("./local/extras/*.tsx"));
const byPage: Partial<Record<ComponentName, string[]>> = manifest;

export const SidebarExamples = lazy(() => import("./SidebarExamples"));
const AlertIntents = lazy(() => import("./AlertIntents"));
const CardAppearances = lazy(() => import("./CardAppearances"));
const FieldAppearances = lazy(() => import("./FieldAppearances"));

function exampleTitle(page: string, name: string) {
  if (name === "calendar-hijri") return "Persian (Jalali) Calendar";
  if (page === "direction" && name === "card-rtl") return "Card RTL";
  if (name.endsWith("-rtl")) return "RTL";
  const suffix = name.startsWith(page + "-") ? name.slice(page.length + 1) : name;
  return suffix.replace(/(^|-)([a-z])/g, (_, separator, char) =>
    (separator ? " " : "") + char.toUpperCase()
  );
}

function loadPage(name: ComponentName) {
  const page = pages.get(name)?.();
  if (!page) throw new Error("Missing catalog example: " + name);
  const examples = byPage[name]?.map(async id => {
    const preview = previews.get(id)?.();
    if (!preview) throw new Error("Missing preview: " + id);
    return { id, ...await preview };
  });
  // Observe every rejection immediately, even when a shared dependency fails.
  // Mount the whole page together so Recharts never measures a hidden partial tree.
  return Promise.all([page, examples && Promise.all(examples), extras.get(name)?.()]);
}

// Suspense retries must read the same promise, even before the page first mounts.
const pendingPages = new Map<ComponentName, ReturnType<typeof loadPage>>();

export function ComponentPage({ name }: { name: ComponentName }) {
  if (name === "sidebar") return <SidebarExamples />;
  let pending = pendingPages.get(name);
  if (!pending) {
    pending = loadPage(name);
    pendingPages.set(name, pending);
  }
  const [main, examples, extra] = use(pending);

  return (
    <>
      {name === "alert" && <SourceFile value="AlertIntents.tsx"><AlertIntents /></SourceFile>}
      {name === "card" && <SourceFile value="CardAppearances.tsx"><CardAppearances /></SourceFile>}
      {(name === "input" || name === "combobox" || name === "select" ||
        name === "textarea" || name === "input-group" || name === "native-select") && (
        <SourceFile value="FieldAppearances.tsx">
          <FieldAppearances kind={name} />
          {name === "input-group" && <FieldAppearances kind="input-group-textarea" />}
        </SourceFile>
      )}
      <SourceFile value={main.file}><main.Demo /></SourceFile>
      {examples && (
        <ExampleWrapper className="min-h-0">
          {examples.map(({ id, file, Demo }) => (
            <Example key={id} source={file} title={exampleTitle(name, id)} data-example={id}>
              {id.endsWith("-rtl") ? <DocumentedRtl><Demo /></DocumentedRtl> : <Demo />}
            </Example>
          ))}
        </ExampleWrapper>
      )}
      {extra && <SourceFile value={extra.file}><extra.Demo /></SourceFile>}
    </>
  );
}
