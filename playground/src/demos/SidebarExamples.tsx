import { lazy, useState } from "react"
import { ArrowUpRightIcon, MonitorIcon, SmartphoneIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RailSwitch } from "./SidebarPreviewRail"

const Workspace = lazy(() => import("./audit-local/sidebar"))

const examples = [
  {
    id: "standard", title: "Standard", setting: 'variant="sidebar"',
    description: "La barra aderisce al bordo sinistro. Chiudila per estendere il contenuto a tutta larghezza.",
    Demo: lazy(() => import("./upstream/sidebar-example")),
  },
  {
    id: "floating", title: "Floating", setting: 'variant="floating"',
    description: "La barra è staccata dai bordi, con angoli arrotondati e ombra. Apri i menu delle sezioni.",
    Demo: lazy(() => import("./upstream/sidebar-floating-example")),
  },
  {
    id: "inset", title: "Inset", setting: 'variant="inset"',
    description: "Il contenuto principale è un pannello rientrato. La barra condivide lo sfondo della finestra.",
    Demo: lazy(() => import("./upstream/sidebar-inset-example")),
  },
  {
    id: "icon", title: "Icon", setting: 'collapsible="icon"',
    description: "Comprimi la barra per lasciare visibili solo le icone e passa il mouse su una voce.",
    Demo: lazy(() => import("./upstream/sidebar-icon-example")),
  },
  {
    id: "right", title: "Destra", setting: 'side="right"',
    description: "La barra si apre e si chiude sul lato destro. Prova anche i due formati del sottomenu.",
    Demo: () => <Workspace layout="right" />,
  },
  {
    id: "fixed", title: "Permanente", setting: 'collapsible="none"',
    description: "La barra resta visibile accanto al contenuto, anche quando la finestra si restringe.",
    Demo: () => <Workspace layout="fixed" />,
  },
  {
    id: "controlled", title: "Controllata", setting: 'open={open}',
    description: "Su desktop puoi cambiare la larghezza e disattivare il clic sul bordo. Il pulsante e Ctrl/⌘ + B restano attivi.",
    Demo: () => <Workspace layout="controlled" />,
  },
  {
    id: "rtl", title: "RTL", setting: 'dir="rtl"',
    description: "Passa da arabo o ebraico a inglese per confrontare la direzione del testo e il lato della barra.",
    Demo: lazy(() => import("./audit-upstream/sidebar-rtl")),
  },
]

function PreviewSection({ example }: { example: typeof examples[number] }) {
  const { id, title, description } = example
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
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-4 @min-[770px]:flex">
            {id !== "fixed" && (
              <RailSwitch checked={railEnabled} onCheckedChange={setRailEnabled} disabled={mobile} />
            )}
            <Tabs value={mobile ? "mobile" : "desktop"} onValueChange={value => setMobile(value === "mobile")}>
              <TabsList aria-label={`Dimensione anteprima ${title}`}>
                <TabsTrigger value="desktop" aria-label="Desktop" title="Desktop"><MonitorIcon /></TabsTrigger>
                <TabsTrigger value="mobile" aria-label="Mobile" title="Mobile"><SmartphoneIcon /></TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <a href={railEnabled ? href : href + "&rail=off"} target="_blank" rel="noopener" aria-label={`Apri ${title} in una nuova scheda`}
            className={buttonVariants({ variant: "outline", size: "sm" })}>
            Apri a tutta pagina <ArrowUpRightIcon data-icon="inline-end" />
          </a>
        </div>
      </div>
      <iframe title={`Sidebar ${title}`} src={href} loading="lazy" data-rail={railEnabled ? "on" : "off"}
        className={`mx-auto block h-[clamp(36rem,72dvh,52rem)] w-full rounded-xl border bg-background ${mobile ? "@min-[770px]:max-w-[390px]" : ""}`} />
    </section>
  )
}

export default function SidebarExamples({ preview }: { preview?: string }) {
  if (preview) {
    const Demo = examples.find(item => item.id === preview)?.Demo
    return Demo ? <Demo /> : <a className="underline" href="?component=sidebar">Torna agli esempi Sidebar</a>
  }

  return (
    <div className="grid grid-cols-1 gap-10">
      <nav aria-label="Esempi Sidebar" className="flex flex-wrap gap-2">
        {examples.map(({ id, title }) => (
          <a key={id} href={`#${id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{title}</a>
        ))}
      </nav>
      {examples.map(example => <PreviewSection key={example.id} example={example} />)}
    </div>
  )
}
