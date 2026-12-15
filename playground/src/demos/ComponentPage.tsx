import { lazy, type ComponentType } from "react";
import manifest from "./audit-upstream/manifest.json";
import { indexDemos, type ComponentName } from "./catalog";
import { DocumentedRtl } from "./DocumentedRtl";
import { Example, ExampleWrapper } from "./example";

type Demo = { default: ComponentType };

function lazyDemos(files: Record<string, () => Promise<Demo>>, suffix: ".tsx" | "-example.tsx" = ".tsx") {
  const demos = new Map<string, ComponentType>();
  for (const [name, path] of indexDemos(Object.keys(files), suffix)) {
    demos.set(name, lazy(files[path]));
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
  if (name.endsWith("-rtl")) return "RTL";
  const suffix = name.startsWith(page + "-") ? name.slice(page.length + 1) : name;
  return suffix.replace(/(^|-)([a-z])/g, (_, separator, char) =>
    (separator ? " " : "") + char.toUpperCase()
  );
}

export function ComponentPage({ name }: { name: ComponentName }) {
  if (name === "sidebar") return <SidebarExamples />;
  const Main = pages.get(name);
  if (!Main) throw new Error("Missing catalog example: " + name);
  const examples = byPage[name];
  const Extra = extras.get(name);

  return (
    <>
      {name === "alert" && <AlertIntents />}
      {name === "card" && <CardAppearances />}
      {(name === "input" || name === "combobox" || name === "select" ||
        name === "textarea" || name === "input-group" || name === "native-select") && <FieldAppearances kind={name} />}
      {name === "input-group" && <FieldAppearances kind="input-group-textarea" />}
      <Main />
      {examples && (
        <ExampleWrapper className="min-h-0">
          {examples.map(id => {
            const Preview = previews.get(id);
            if (!Preview) throw new Error("Missing preview: " + id);
            return (
              <Example key={id} title={exampleTitle(name, id)} data-example={id}>
                {id.endsWith("-rtl") ? <DocumentedRtl><Preview /></DocumentedRtl> : <Preview />}
              </Example>
            );
          })}
        </ExampleWrapper>
      )}
      {Extra && <Extra />}
    </>
  );
}
