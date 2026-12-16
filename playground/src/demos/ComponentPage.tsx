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
    let pending: Promise<{ Demo: ComponentType; file: string }> | undefined;
    demos.set(name, () => pending ??= files[path]().then(({ default: Demo }) => ({ Demo, file: path.slice(2) })));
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

export function ComponentPage({ name }: { name: ComponentName }) {
  if (name === "sidebar") return <SidebarExamples />;
  // Start all imports together and resolve them before mounting any demo. In particular,
  // Recharts must never measure a partially loaded tree hidden by Suspense.
  const page = pages.get(name)?.();
  if (!page) throw new Error("Missing catalog example: " + name);
  const previewsForPage = byPage[name]?.map(id => {
    const preview = previews.get(id)?.();
    if (!preview) throw new Error("Missing preview: " + id);
    return { id, preview };
  });
  const supplement = extras.get(name)?.();
  const main = use(page);
  const examples = previewsForPage?.map(({ id, preview }) => ({ id, ...use(preview) }));
  const extra = supplement && use(supplement);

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
