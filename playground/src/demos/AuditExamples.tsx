import { lazy, type ComponentType } from "react"

import { DocumentedRtl } from "./DocumentedRtl"
import { Example, ExampleWrapper } from "./example"
import manifest from "./audit-upstream/manifest.json"

function lazyByName(files: Record<string, () => Promise<{ default: ComponentType }>>) {
  return Object.fromEntries(
    Object.entries(files).map(([file, load]) => [
      file.split("/").at(-1)?.replace(/\.tsx$/, ""),
      lazy(load),
    ])
  )
}

const documented = lazyByName(import.meta.glob<{ default: ComponentType }>(["./audit-upstream/*.tsx", "./local/previews/*.tsx"]))
const local = lazyByName(import.meta.glob<{ default: ComponentType }>("./audit-local/*.tsx"))

const documentedByPage: Readonly<Record<string, readonly string[]>> = manifest

function exampleTitle(page: string, name: string) {
  if (name === "calendar-hijri") return "Persian (Jalali) Calendar"
  if (name.endsWith("-rtl")) return "RTL"
  const suffix = name.startsWith(page + "-") ? name.slice(page.length + 1) : name
  return suffix.replace(/(^|-)([a-z])/g, (_, separator, char) =>
    (separator ? " " : "") + char.toUpperCase()
  )
}

export function AuditExamples({ page }: { page: string }) {
  const examples = documentedByPage[page]
  const LocalExamples = local[page]

  return (
    <>
      {examples && (
        <ExampleWrapper className="min-h-0">
          {examples.map((name) => {
            const Preview = documented[name]
            return (
              <Example key={name} title={exampleTitle(page, name)} data-example={name}>
                {name.endsWith("-rtl") ? (
                  <DocumentedRtl><Preview /></DocumentedRtl>
                ) : <Preview />}
              </Example>
            )
          })}
        </ExampleWrapper>
      )}
      {LocalExamples && <LocalExamples />}
    </>
  )
}
