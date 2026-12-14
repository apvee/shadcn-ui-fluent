import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type MouseEvent } from "react";
import { ThemeProvider } from "next-themes";
import { ArrowUpRightIcon, MoonIcon, SearchIcon, SunIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { componentNames as registryComponentNames } from "@/demos/catalog.generated";
import { documentedComponentNames } from "@/demos/documented/catalog.generated";
import { DirectionExample, FormExample } from "@/demos/ComposedExamples";
import { CarouselVariants, FieldVariants, InputGroupVariants } from "@/demos/AdditionalVariants";
import { AuditExamples } from "@/demos/AuditExamples";
import { PortalBoundary } from "./PortalBoundary";
import { galleryAccent, galleryAccents } from "./demos/preview/gallery-accents";
import "./layout.css";

type Skin = "nova" | "fluent";
type Mode = "light" | "dark";
const componentNames = [...registryComponentNames, ...documentedComponentNames].sort();
type ComponentName = typeof componentNames[number];
type Page = { view: "gallery" | "provider" } | { view: "component"; name: ComponentName };

const files = import.meta.glob<{ default: ComponentType }>("./demos/upstream/*.tsx");
const examples = Object.fromEntries(
  Object.entries(files).map(([file, loader]) => [file.split("/").at(-1)?.replace(/-example\.tsx$/, ""), lazy(loader)]),
);
const Gallery = lazy(() => import("./demos/preview/Gallery"));
const AlertIntents = lazy(() => import("./demos/AlertIntents"));
const CardAppearances = lazy(() => import("./demos/CardAppearances"));
const FieldAppearances = lazy(() => import("./demos/FieldAppearances"));
const ProviderExample = lazy(() => import("./ProviderExample"));
const SidebarExamples = lazy(() => import("./demos/SidebarExamples"));
const ToastExample = lazy(() => import("./demos/ToastExample"));

const specialNames: Partial<Record<ComponentName, string>> = {
  "input-otp": "Input OTP",
  "kbd": "Kbd",
  "sonner": "Sonner",
};

function label(name: ComponentName) {
  return specialNames[name] ?? name.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
}

function currentPage(): Page {
  const params = new URLSearchParams(location.search);
  const name = componentNames.find((entry) => entry === params.get("component"));
  if (name) return { view: "component", name };
  return { view: params.get("view") === "provider" ? "provider" : "gallery" };
}

function getHref(page: Page) {
  if (page.view === "component") return "?component=" + page.name;
  return page.view === "gallery" ? "?" : "?view=" + page.view;
}

function ComponentPage({ name }: { name: ComponentName }) {
  if (name === "direction") return <DirectionExample />;
  if (name === "form") return <FormExample />;
  if (name === "sidebar") return <SidebarExamples />;
  const Example = name === "toast" ? ToastExample : examples[name];
  if (!Example) throw new Error(`Missing catalog example: ${name}`);
  return (
    <>
      {name === "alert" && <AlertIntents />}
      {name === "card" && <CardAppearances />}
      {(name === "input" || name === "combobox" || name === "select" ||
        name === "textarea" || name === "input-group" || name === "native-select") && <FieldAppearances kind={name} />}
      {name === "input-group" && <FieldAppearances kind="input-group-textarea" />}
      <Example />
      {name === "carousel" && <CarouselVariants />}
      {name === "field" && <FieldVariants />}
      {name === "input-group" && <InputGroupVariants />}
    </>
  );
}

function CatalogSidebar({ page, navigate }: {
  page: Page;
  navigate: (event: MouseEvent<HTMLAnchorElement>, destination: Page) => void;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const [search, setSearch] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const names = componentNames.filter((name) => label(name).toLowerCase().includes(search.trim().toLowerCase()));

  useEffect(() => {
    setOpenMobile(false);
  }, [page, isMobile, setOpenMobile]);

  useEffect(() => {
    if (isMobile) return;
    // The desktop catalog has no toggle. Keep the provider's window shortcut
    // from cancelling the browser default or writing a sidebar_state cookie.
    function keepBrowserShortcut(event: KeyboardEvent) {
      if (event.key === "b" && (event.ctrlKey || event.metaKey)) event.stopPropagation();
    }
    document.addEventListener("keydown", keepBrowserShortcut);
    return () => document.removeEventListener("keydown", keepBrowserShortcut);
  }, [isMobile]);

  function pageLink(destination: Page, title: string, active: boolean) {
    return (
      <SidebarMenuButton
        isActive={active}
        render={
          <a
            href={getHref(destination)}
            aria-current={active ? "page" : undefined}
            onClick={(event) => navigate(event, destination)}
          />
        }
      >
        <span>{title}</span>
      </SidebarMenuButton>
    );
  }

  return (
    <Sidebar collapsible={isMobile ? "offcanvas" : "none"} className="h-auto w-full border-e border-sidebar-border">
      <nav aria-label="Catalogo" className="flex min-h-0 flex-1 flex-col md:sticky md:top-16 md:max-h-[calc(100dvh-4rem)]">
        <SidebarHeader className="shrink-0 gap-1">
          <SidebarMenu className="mb-3">
            <SidebarMenuItem>{pageLink({ view: "gallery" }, "Galleria", page.view === "gallery")}</SidebarMenuItem>
            <SidebarMenuItem>{pageLink({ view: "provider" }, "FluentProvider", page.view === "provider")}</SidebarMenuItem>
          </SidebarMenu>
          <SidebarGroupLabel render={<h2 />} className="justify-between">
            Componenti <Badge variant="secondary">{componentNames.length}</Badge>
          </SidebarGroupLabel>
          <InputGroup>
            <InputGroupAddon><SearchIcon /></InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label="Cerca componente"
              placeholder="Cerca componente"
              value={search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                listRef.current?.scrollTo(0, 0);
              }}
            />
          </InputGroup>
        </SidebarHeader>
        <SidebarContent ref={listRef} className="overscroll-contain">
          <SidebarGroup className="pt-1">
            {names.length ? (
              <SidebarMenu>
                {names.map((name) => (
                  <SidebarMenuItem key={name}>
                    {pageLink({ view: "component", name }, label(name), page.view === "component" && page.name === name)}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            ) : (
              <Empty className="p-2 md:p-2"><EmptyDescription role="status">Nessun componente trovato.</EmptyDescription></Empty>
            )}
          </SidebarGroup>
        </SidebarContent>
      </nav>
    </Sidebar>
  );
}

const sidebarPreview = new URLSearchParams(location.search).get("sidebar-preview");

export default function App() {
  const [skin, setSkin] = useState<Skin>(() => localStorage.getItem("shadcn-ui-fluent-skin") === "nova" ? "nova" : "fluent");
  const [mode, setMode] = useState<Mode>(() => localStorage.getItem("shadcn-ui-fluent-mode") === "dark" ? "dark" : "light");
  const [page, setPage] = useState(currentPage);
  const [accent, setAccent] = useState(() => galleryAccent(localStorage.getItem("shadcn-ui-fluent-gallery-accent")));
  const showAccent = page.view === "gallery" && skin === "fluent";
  const title = page.view === "component" ? label(page.name)
    : { gallery: "Galleria", provider: "FluentProvider" }[page.view];

  useEffect(() => {
    if (sidebarPreview) {
      // Each embedded example has its own viewport and keyboard shortcuts.
      const syncTheme = (event: StorageEvent) => {
        if (event.key === "shadcn-ui-fluent-skin") setSkin(event.newValue === "nova" ? "nova" : "fluent");
        if (event.key === "shadcn-ui-fluent-mode") setMode(event.newValue === "dark" ? "dark" : "light");
      };
      window.addEventListener("storage", syncTheme);
      return () => window.removeEventListener("storage", syncTheme);
    }
    localStorage.setItem("shadcn-ui-fluent-skin", skin);
    localStorage.setItem("shadcn-ui-fluent-mode", mode);
    localStorage.setItem("shadcn-ui-fluent-gallery-accent", accent);
  }, [skin, mode, accent]);

  useEffect(() => {
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  useEffect(() => {
    const onPopState = () => setPage(currentPage());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.title = (sidebarPreview ? "Sidebar · " + sidebarPreview : title) + " · Fluent Playground";
  }, [title]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, destination: Page) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    window.history.pushState(null, "", getHref(destination));
    setPage(destination);
    window.scrollTo(0, 0);
    document.getElementById("playground-content")?.focus({ preventScroll: true });
  }

  if (sidebarPreview) {
    return (
      <div className={`playground min-h-svh bg-background text-foreground ${mode === "dark" ? "dark" : ""}`} data-skin={skin}>
        <PortalBoundary>
          <TooltipProvider>
            <Suspense fallback={<Spinner className="m-4" />}><SidebarExamples preview={sidebarPreview} /></Suspense>
          </TooltipProvider>
        </PortalBoundary>
      </div>
    );
  }

  return (
    <ThemeProvider attribute="class" forcedTheme={mode} enableSystem={false}>
      <SidebarProvider className={`playground block min-h-screen bg-background text-foreground ${mode === "dark" ? "dark" : ""}`}
        data-skin={skin} data-gallery-accent={showAccent ? accent : undefined}>
        <PortalBoundary>
          <TooltipProvider>
            <a className="playground-skip" href="#playground-content">Vai al contenuto</a>
            <header className="playground-header">
              <div className="flex items-center gap-2">
                <SidebarTrigger aria-label="Apri catalogo" aria-haspopup="dialog" className="md:hidden" />
                <a className="playground-brand" href="?" onClick={(event) => navigate(event, { view: "gallery" })}>
                  <span className="playground-mark" aria-hidden="true"><i /><i /><i /></span>
                  <span className="hidden text-muted-foreground sm:inline">shadcn/ui</span>
                  <span aria-hidden="true" className="hidden text-muted-foreground sm:inline">/</span>
                  <span>Fluent Playground</span>
                </a>
              </div>
              <div className="playground-header-actions">
                <Tabs value={skin} onValueChange={(value) => {
                  if (value === "nova" || value === "fluent") setSkin(value);
                }}>
                  <TabsList aria-label="Tema">
                    <TabsTrigger value="nova">Nova</TabsTrigger>
                    <TabsTrigger value="fluent">Fluent UI 9</TabsTrigger>
                  </TabsList>
                </Tabs>
                <Tabs value={mode} onValueChange={(value) => {
                  if (value === "light" || value === "dark") setMode(value);
                }}>
                  <TabsList aria-label="Aspetto">
                    <TabsTrigger value="light" title="Chiaro" aria-label="Chiaro"><SunIcon /></TabsTrigger>
                    <TabsTrigger value="dark" title="Scuro" aria-label="Scuro"><MoonIcon /></TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </header>
            <div className="min-h-[calc(100dvh-60px)] md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
              <CatalogSidebar page={page} navigate={navigate} />
              <main id="playground-content" tabIndex={-1} className="playground-content"
                data-component={page.view === "component" ? page.name : undefined}>
                <div className="playground-page-header">
                  <div>
                    <h1>{title}</h1>
                    {page.view === "gallery" && <p>Composizioni interattive costruite con Base UI e Nova.</p>}
                    {page.view === "provider" && <p>Verifica i token Fluent in un controllo e in un dialog aperto.</p>}
                  </div>
                  {showAccent && (
                    <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                      <div className="grid gap-1">
                        <Label htmlFor="gallery-accent">Accento Fluent</Label>
                        <NativeSelect id="gallery-accent" value={accent} onChange={(event) => setAccent(galleryAccent(event.currentTarget.value))}>
                          {Object.entries(galleryAccents).map(([value, name]) => <NativeSelectOption value={value} key={value}>{name}</NativeSelectOption>)}
                        </NativeSelect>
                      </div>
                      <div className="flex h-8 items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-sm bg-primary" />Primario</span>
                        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-3 rounded-sm border border-ring" />Ring</span>
                      </div>
                    </div>
                  )}
                  {page.view === "component" && (
                    <a className={buttonVariants({ variant: "link", size: "sm" })} href={page.name === "form" ? "https://base-ui.com/react/components/form" : `https://ui.shadcn.com/docs/components/${page.name}`}>
                      Documentazione <ArrowUpRightIcon data-icon="inline-end" />
                    </a>
                  )}
                </div>
                <Suspense fallback={<p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner aria-hidden="true" /> Caricamento…</p>}>
                  {page.view === "gallery" && <Gallery />}
                  {page.view === "provider" && <ProviderExample mode={mode} />}
                  {page.view === "component" && (
                    <>
                      <ComponentPage key={page.name} name={page.name} />
                      {page.name !== "sidebar" && <AuditExamples key={page.name + "-additional"} page={page.name} />}
                    </>
                  )}
                </Suspense>
              </main>
            </div>
            <Toaster theme={mode} />
          </TooltipProvider>
        </PortalBoundary>
      </SidebarProvider>
    </ThemeProvider>
  );
}
