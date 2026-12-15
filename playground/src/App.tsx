import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type MouseEvent } from "react";
import { ThemeProvider } from "next-themes";
import { ArrowUpRightIcon, MoonIcon, SearchIcon, SunIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { componentNames as registryComponentNames } from "@/demos/catalog.generated";
import { documentedComponentNames } from "@/demos/documented/catalog.generated";
import { DirectionExample, FormExample } from "@/demos/ComposedExamples";
import { CarouselVariants, FieldVariants, InputGroupVariants } from "@/demos/AdditionalVariants";
import { AuditExamples } from "@/demos/AuditExamples";
import { Introduction } from "./Introduction";
import { ExamplesSkeleton, GallerySkeleton, ReferenceSkeleton, SidebarSkeleton } from "./LoadingSkeletons";
import { PortalBoundary } from "./PortalBoundary";
import { galleryAccent, galleryAccents } from "./demos/preview/gallery-accents";
import { documentation } from "./reference/sources";
import "./layout.css";

type Skin = "nova" | "fluent";
type Mode = "light" | "dark";
const componentNames = [...registryComponentNames, ...documentedComponentNames].sort();
type ComponentName = typeof componentNames[number];
const views = { introduction: "Introduction", gallery: "Gallery" };
type Page = { view: keyof typeof views } | { view: "component"; name: ComponentName };

const files = import.meta.glob<{ default: ComponentType }>(["./demos/upstream/*.tsx", "./demos/local/pages/*.tsx"]);
const examples = Object.fromEntries(
  Object.entries(files).map(([file, loader]) => [file.split("/").at(-1)?.replace(/-example\.tsx$/, ""), lazy(loader)]),
);
const ComponentReference = lazy(() => import("./reference/ComponentReference"));
const Gallery = lazy(() => import("./demos/preview/Gallery"));
const AlertIntents = lazy(() => import("./demos/AlertIntents"));
const CardAppearances = lazy(() => import("./demos/CardAppearances"));
const FieldAppearances = lazy(() => import("./demos/FieldAppearances"));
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
  const view = params.get("view");
  return { view: view === "gallery" ? view : "introduction" };
}

function getHref(page: Page) {
  if (page.view === "component") return "?component=" + page.name;
  return page.view === "introduction" ? "?" : "?view=" + page.view;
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
      <nav aria-label="Catalog" className="flex min-h-0 flex-1 flex-col md:sticky md:top-14 md:max-h-[calc(100dvh-3.5rem)]">
        <SidebarHeader className="shrink-0 gap-1">
          <SidebarMenu className="mb-3">
            {(["introduction", "gallery"] as const).map((view) => (
              <SidebarMenuItem key={view}>{pageLink({ view }, views[view], page.view === view)}</SidebarMenuItem>
            ))}
          </SidebarMenu>
          <SidebarGroupLabel render={<h2 />} className="justify-between">
            Components <Badge variant="secondary">{componentNames.length}</Badge>
          </SidebarGroupLabel>
          <InputGroup>
            <InputGroupAddon><SearchIcon /></InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label="Search components"
              placeholder="Search components"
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
              <Empty className="p-2 md:p-2"><EmptyDescription role="status">No components found.</EmptyDescription></Empty>
            )}
          </SidebarGroup>
        </SidebarContent>
      </nav>
    </Sidebar>
  );
}

const playgroundTitle = "shadcn/ui | Fluent Playground";
const repository = "https://github.com/apvee/shadcn-ui-fluent";
const accentKey = "shadcn-ui-fluent-gallery-accent";
const sidebarPreview = new URLSearchParams(location.search).get("sidebar-preview");

export default function App() {
  const [skin, setSkin] = useState<Skin>(() =>
    sidebarPreview && localStorage.getItem("shadcn-ui-fluent-skin") === "nova" ? "nova" : "fluent"
  );
  const [mode, setMode] = useState<Mode>(() => localStorage.getItem("shadcn-ui-fluent-mode") === "dark" ? "dark" : "light");
  const [page, setPage] = useState(currentPage);
  const [accent, setAccent] = useState(() => galleryAccent(localStorage.getItem(accentKey)));
  const activeAccent = skin === "fluent" ? accent : undefined;
  const title = page.view === "component" ? label(page.name) : views[page.view];

  useEffect(() => {
    if (sidebarPreview) {
      // Each embedded example has its own viewport and keyboard shortcuts.
      const syncTheme = (event: StorageEvent) => {
        if (event.key === "shadcn-ui-fluent-skin") setSkin(event.newValue === "nova" ? "nova" : "fluent");
        if (event.key === "shadcn-ui-fluent-mode") setMode(event.newValue === "dark" ? "dark" : "light");
        if (event.key === accentKey) setAccent(galleryAccent(event.newValue));
      };
      window.addEventListener("storage", syncTheme);
      return () => window.removeEventListener("storage", syncTheme);
    }
    localStorage.setItem("shadcn-ui-fluent-skin", skin);
    localStorage.setItem("shadcn-ui-fluent-mode", mode);
    localStorage.setItem(accentKey, accent);
  }, [skin, mode, accent]);

  useEffect(() => {
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  useEffect(() => {
    const onPopState = () => {
      setPage(currentPage());
      document.getElementById("playground-content")?.focus({ preventScroll: true });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const section = sidebarPreview ? "Sidebar · " + sidebarPreview : page.view === "introduction" ? "" : title;
    document.title = section ? `${section} · ${playgroundTitle}` : playgroundTitle;
  }, [page.view, title]);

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
      <div className={`playground min-h-svh bg-background text-foreground ${mode === "dark" ? "dark" : ""}`}
        data-skin={skin} data-gallery-accent={activeAccent}>
        <PortalBoundary>
          <TooltipProvider>
            <Suspense fallback={<SidebarSkeleton />}><SidebarExamples preview={sidebarPreview} /></Suspense>
          </TooltipProvider>
        </PortalBoundary>
      </div>
    );
  }

  return (
    <ThemeProvider attribute="class" forcedTheme={mode} enableSystem={false}>
      <SidebarProvider className={`playground block min-h-screen bg-background text-foreground ${mode === "dark" ? "dark" : ""}`}
        data-skin={skin} data-gallery-accent={activeAccent}>
        <PortalBoundary>
          <TooltipProvider>
            <a className="playground-skip" href="#playground-content">Skip to content</a>
            <header className="sticky top-0 z-21 grid grid-cols-[1fr_auto] items-center gap-2 border-b bg-background p-2 md:h-14 md:grid-cols-[1fr_auto_auto_auto] md:gap-3 md:in-data-[skin=fluent]:ps-(--space-x-md) md:pe-4">
              <div className="flex items-center gap-2">
                <SidebarTrigger aria-label="Open catalog" aria-haspopup="dialog" className="md:hidden" />
                <a className="flex items-center gap-2.5 text-base whitespace-nowrap" aria-label={playgroundTitle}
                  href="?" onClick={(event) => navigate(event, { view: "introduction" })}>
                  <span aria-hidden="true" className="grid size-7 shrink-0 grid-rows-3 gap-0.5 rounded-lg bg-primary p-1.5 *:rounded-xs *:bg-primary-foreground">
                    <i /><i className="w-3/4" /><i className="w-1/2" />
                  </span>
                  <span className="hidden font-medium text-muted-foreground lg:inline">shadcn/ui</span>
                  <Separator orientation="vertical" aria-hidden="true" className="hidden h-5 data-vertical:self-center lg:block" />
                  <span className="font-semibold tracking-tight">Fluent Playground</span>
                </a>
              </div>
              <div className="playground-header-actions col-span-full row-start-2 flex flex-wrap items-center gap-1.5 md:col-auto md:row-auto md:flex-nowrap md:gap-2">
                <Tabs value={skin} onValueChange={(value) => {
                  if (value === "nova" || value === "fluent") setSkin(value);
                }}>
                  <TabsList aria-label="Theme">
                    <TabsTrigger value="nova">Nova</TabsTrigger>
                    <TabsTrigger value="fluent"><span>Fluent<span className="max-[23rem]:sr-only"> UI 9</span></span></TabsTrigger>
                  </TabsList>
                </Tabs>
                <Tabs value={mode} onValueChange={(value) => {
                  if (value === "light" || value === "dark") setMode(value);
                }}>
                  <TabsList aria-label="Appearance">
                    <TabsTrigger value="light" title="Light" aria-label="Light"><SunIcon /></TabsTrigger>
                    <TabsTrigger value="dark" title="Dark" aria-label="Dark"><MoonIcon /></TabsTrigger>
                  </TabsList>
                </Tabs>
                {activeAccent && (
                  <>
                    <Label className="max-[56rem]:sr-only" htmlFor="gallery-accent">Fluent accent</Label>
                    <Select items={galleryAccents} value={accent} onValueChange={(value) => setAccent(galleryAccent(value))}>
                      <SelectTrigger id="gallery-accent" className="w-33">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end" alignItemWithTrigger={false}>
                        <SelectGroup>
                          {Object.entries(galleryAccents).map(([value, name]) => (
                            <SelectItem key={value} value={value}>{name}</SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </>
                )}
              </div>
              <Separator orientation="vertical" aria-hidden="true" className="hidden h-5 data-vertical:self-center md:block" />
              <Tooltip>
                <TooltipTrigger
                  aria-label="View shadcn-ui-fluent on GitHub"
                  render={<a className={buttonVariants({ variant: "ghost", size: "icon" })} href={repository} />}
                >
                  <GitHubIcon />
                </TooltipTrigger>
                <TooltipContent side="bottom" align="end">View repository on GitHub</TooltipContent>
              </Tooltip>
            </header>
            <div className="min-h-[calc(100dvh-3.5rem)] md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
              <CatalogSidebar page={page} navigate={navigate} />
              <main id="playground-content" tabIndex={-1} className="playground-content" aria-labelledby="playground-title"
                data-component={page.view === "component" ? page.name : undefined}>
                <div className="playground-page-header">
                  <div>
                    <h1 id="playground-title">{title}</h1>
                    {page.view === "gallery" && <p>Explore interactive examples built with Base UI and Nova.</p>}
                  </div>
                  {page.view === "component" && (
                    <div className="flex flex-wrap gap-1">
                      <a className={buttonVariants({ variant: "link", size: "sm" })} href="#api-reference">API Reference</a>
                      <a className={buttonVariants({ variant: "link", size: "sm" })} href={documentation(page.name)}>
                        Documentation <ArrowUpRightIcon data-icon="inline-end" />
                      </a>
                    </div>
                  )}
                </div>
                {page.view === "introduction" && <Introduction mode={mode} repository={repository} navigate={navigate} />}
                {page.view === "gallery" && <Suspense fallback={<GallerySkeleton />}><Gallery /></Suspense>}
                {page.view === "component" && (
                  <div key={page.name} className="rounded-2xl bg-muted [&_[data-slot=example-content]]:rounded-xl [&_[data-slot=example-content]]:bg-background">
                    <Suspense fallback={page.name === "sidebar" ? <div className="p-3 sm:p-6"><SidebarSkeleton /></div> : <ExamplesSkeleton name={page.name} />}>
                      <ComponentPage name={page.name} />
                      {page.name !== "sidebar" && <AuditExamples page={page.name} />}
                    </Suspense>
                  </div>
                )}
                {page.view === "component" && (
                  <section className="mx-auto mt-12 max-w-5xl border-t pt-8" aria-labelledby="api-reference">
                    <h2 id="api-reference" tabIndex={-1} className="scroll-mt-32 text-2xl font-semibold">API Reference</h2>
                    <Suspense fallback={<ReferenceSkeleton />}>
                      <ComponentReference key={page.name} name={page.name} />
                    </Suspense>
                  </section>
                )}
              </main>
            </div>
            <Toaster theme={mode} />
          </TooltipProvider>
        </PortalBoundary>
      </SidebarProvider>
    </ThemeProvider>
  );
}

// shadcn-ui/ui@70304de0518ed66f019ffdc2df51c1703cef23c4, apps/v4/components/icons.tsx (MIT, see LICENSE.shadcn.md).
function GitHubIcon() {
  return (
    <svg viewBox="0 0 438.549 438.549" aria-hidden="true">
      <path
        fill="currentColor"
        d="M409.132 114.573c-19.608-33.596-46.205-60.194-79.798-79.8-33.598-19.607-70.277-29.408-110.063-29.408-39.781 0-76.472 9.804-110.063 29.408-33.596 19.605-60.192 46.204-79.8 79.8C9.803 148.168 0 184.854 0 224.63c0 47.78 13.94 90.745 41.827 128.906 27.884 38.164 63.906 64.572 108.063 79.227 5.14.954 8.945.283 11.419-1.996 2.475-2.282 3.711-5.14 3.711-8.562 0-.571-.049-5.708-.144-15.417a2549.81 2549.81 0 01-.144-25.406l-6.567 1.136c-4.187.767-9.469 1.092-15.846 1-6.374-.089-12.991-.757-19.842-1.999-6.854-1.231-13.229-4.086-19.13-8.559-5.898-4.473-10.085-10.328-12.56-17.556l-2.855-6.57c-1.903-4.374-4.899-9.233-8.992-14.559-4.093-5.331-8.232-8.945-12.419-10.848l-1.999-1.431c-1.332-.951-2.568-2.098-3.711-3.429-1.142-1.331-1.997-2.663-2.568-3.997-.572-1.335-.098-2.43 1.427-3.289 1.525-.859 4.281-1.276 8.28-1.276l5.708.853c3.807.763 8.516 3.042 14.133 6.851 5.614 3.806 10.229 8.754 13.846 14.842 4.38 7.806 9.657 13.754 15.846 17.847 6.184 4.093 12.419 6.136 18.699 6.136 6.28 0 11.704-.476 16.274-1.423 4.565-.952 8.848-2.383 12.847-4.285 1.713-12.758 6.377-22.559 13.988-29.41-10.848-1.14-20.601-2.857-29.264-5.14-8.658-2.286-17.605-5.996-26.835-11.14-9.235-5.137-16.896-11.516-22.985-19.126-6.09-7.614-11.088-17.61-14.987-29.979-3.901-12.374-5.852-26.648-5.852-42.826 0-23.035 7.52-42.637 22.557-58.817-7.044-17.318-6.379-36.732 1.997-58.24 5.52-1.715 13.706-.428 24.554 3.853 10.85 4.283 18.794 7.952 23.84 10.994 5.046 3.041 9.089 5.618 12.135 7.708 17.705-4.947 35.976-7.421 54.818-7.421s37.117 2.474 54.823 7.421l10.849-6.849c7.419-4.57 16.18-8.758 26.262-12.565 10.088-3.805 17.802-4.853 23.134-3.138 8.562 21.509 9.325 40.922 2.279 58.24 15.036 16.18 22.559 35.787 22.559 58.817 0 16.178-1.958 30.497-5.853 42.966-3.9 12.471-8.941 22.457-15.125 29.979-6.191 7.521-13.901 13.85-23.131 18.986-9.232 5.14-18.182 8.85-26.84 11.136-8.662 2.286-18.415 4.004-29.263 5.146 9.894 8.562 14.842 22.077 14.842 40.539v60.237c0 3.422 1.19 6.279 3.572 8.562 2.379 2.279 6.136 2.95 11.276 1.995 44.163-14.653 80.185-41.062 108.068-79.226 27.88-38.161 41.825-81.126 41.825-128.906-.01-39.771-9.818-76.454-29.414-110.049z"
      ></path>
    </svg>
  );
}
