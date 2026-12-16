import { lazy, useState } from "react"
import { ArrowUpRightIcon, MonitorIcon, SmartphoneIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SourceGroup, useExampleSource } from "@/source/SourceGroup"
import { RailSwitch } from "./SidebarPreviewRail"

const files = import.meta.glob<{ default: React.ComponentType }>("./local/sidebar/*.tsx")
function preview(name: string) {
  const file = "local/sidebar/" + name + ".tsx"
  return { file, Demo: lazy(files["./" + file]) }
}

const Workspace = lazy(() => import("./local/sidebar/workspace"))

const examples = [
  {
    id: "standard", title: "Standard", setting: 'variant="sidebar"',
    description: "The sidebar sits against the left edge. Close it to give the content the full width.",
    ...preview("sidebar-example"),
  },
  {
    id: "floating", title: "Floating", setting: 'variant="floating"',
    description: "The sidebar floats away from the edges with rounded corners and a shadow. Open a section menu to explore its actions.",
    ...preview("sidebar-floating-example"),
  },
  {
    id: "inset", title: "Inset", setting: 'variant="inset"',
    description: "The main content sits in an inset panel. The sidebar shares the window background.",
    ...preview("sidebar-inset-example"),
  },
  {
    id: "icon", title: "Icon", setting: 'collapsible="icon"',
    description: "Collapse the sidebar to icons, then hover over an item.",
    ...preview("sidebar-icon-example"),
  },
  {
    id: "right", title: "Right", setting: 'side="right"',
    description: "The sidebar opens on the right. Try both submenu sizes.",
    file: "local/sidebar/workspace.tsx", Demo: () => <Workspace layout="right" />,
  },
  {
    id: "fixed", title: "Permanent", setting: 'collapsible="none"',
    description: "The sidebar stays visible next to the content even when the window narrows.",
    file: "local/sidebar/workspace.tsx", Demo: () => <Workspace layout="fixed" />,
  },
  {
    id: "controlled", title: "Controlled", setting: 'open={open}',
    description: "On desktop, change the width or disable the clickable rail. The toggle button and Ctrl/⌘ + B still work.",
    file: "local/sidebar/workspace.tsx", Demo: () => <Workspace layout="controlled" />,
  },
  {
    id: "rtl", title: "RTL", setting: 'dir="rtl"',
    description: "Switch between English, Arabic and Hebrew to compare text direction and sidebar placement.",
    ...preview("sidebar-rtl"),
  },
]

function PreviewSection({ example }: { example: typeof examples[number] }) {
  const { id, title, description } = example
  const { button, panel } = useExampleSource(title, example.file)
  const [mobile, setMobile] = useState(false)
  const [railEnabled, setRailEnabled] = useState(true)
  const href = "?sidebar-preview=" + id
  return (
    <section id={id} aria-label={title} data-slot="example" className="@container min-w-0 scroll-mt-24 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
            <Badge variant="secondary"><code>{example.setting}</code></Badge>
            {button}
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-4 @min-[770px]:flex">
            {id !== "fixed" && (
              <RailSwitch checked={railEnabled} onCheckedChange={setRailEnabled} disabled={mobile} />
            )}
            <Tabs value={mobile ? "mobile" : "desktop"} onValueChange={value => setMobile(value === "mobile")}>
              <TabsList aria-label={`${title} preview size`}>
                <TabsTrigger value="desktop" aria-label="Desktop" title="Desktop"><MonitorIcon /></TabsTrigger>
                <TabsTrigger value="mobile" aria-label="Mobile" title="Mobile"><SmartphoneIcon /></TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <a href={railEnabled ? href : href + "&rail=off"} target="_blank" rel="noopener" aria-label={`Open ${title} in a new tab`}
            className={buttonVariants({ variant: "outline", size: "sm" })}>
            Open full page <ArrowUpRightIcon data-icon="inline-end" />
          </a>
        </div>
      </div>
      <iframe title={`Sidebar ${title}`} src={href} loading="lazy" data-rail={railEnabled ? "on" : "off"}
        className={`mx-auto block h-[clamp(36rem,72dvh,52rem)] w-full rounded-xl border bg-background ${mobile ? "@min-[770px]:max-w-[390px]" : ""}`} />
      {panel}
    </section>
  )
}

export default function SidebarExamples({ preview }: { preview?: string }) {
  if (preview) {
    const Demo = examples.find(item => item.id === preview)?.Demo
    return Demo ? <Demo /> : <a className="underline" href="?component=sidebar">Back to Sidebar examples</a>
  }

  return (
    <div className="grid grid-cols-1 gap-10 p-3 sm:p-6">
      <nav aria-label="Sidebar examples" className="flex flex-wrap gap-2">
        {examples.map(({ id, title }) => (
          <a key={id} href={`#${id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{title}</a>
        ))}
      </nav>
      <SourceGroup>{examples.map(example => <PreviewSection key={example.id} example={example} />)}</SourceGroup>
    </div>
  )
}
