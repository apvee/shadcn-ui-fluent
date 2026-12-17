import { lazy, Suspense, useEffect, useState, type MouseEvent } from "react";
import { ThemeProvider } from "next-themes";
import { ArrowUpRightIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ComponentPage, SidebarExamples } from "./demos/ComponentPage";
import { CatalogSidebar } from "./CatalogSidebar";
import { ApiReferenceHeading, BackToTop, OnThisPage, RestoreFragment } from "./PageNavigation";
import { Header, playgroundTitle, repository } from "./Header";
import { currentPage, getHref, label, views, type Page } from "./navigation";
import { usePlaygroundTheme } from "./usePlaygroundTheme";
import { Introduction } from "./Introduction";
import { ExamplesSkeleton, GallerySkeleton, ReferenceSkeleton, SidebarSkeleton } from "./LoadingSkeletons";
import { PortalBoundary } from "./PortalBoundary";
import { documentation } from "./reference/sources";
import "./layout.css";

const ComponentReference = lazy(() => import("./reference/ComponentReference"));
const TypographyGuide = lazy(() => import("./TypographyGuide"));
const Gallery = lazy(() => import("./demos/preview/Gallery"));
const sidebarPreview = new URLSearchParams(location.search).get("sidebar-preview");

export default function App() {
  const theme = usePlaygroundTheme(sidebarPreview);
  const { skin, mode, activeAccent } = theme;
  const scope = `${skin === "fluent" ? "fluent" : ""} ${mode === "dark" ? "dark" : ""}`;
  const [page, setPage] = useState(() => currentPage(location.search));
  const title = page.view === "component" ? label(page.name) : views[page.view];

  useEffect(() => {
    const onPopState = () => {
      const next = currentPage(location.search);
      if (getHref(next) === getHref(page)) return;
      setPage(next);
      document.getElementById("playground-content")?.focus({ preventScroll: true });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [page]);

  useEffect(() => {
    const section = sidebarPreview ? "Sidebar · " + sidebarPreview : page.view === "introduction" ? "" : title;
    document.title = section ? `${section} · ${playgroundTitle}` : playgroundTitle;
  }, [page.view, title]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, destination: Page) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    window.history.pushState(null, "", getHref(destination));
    setPage(destination);
    document.querySelector(".playground-scroll")?.scrollTo(0, 0);
    document.getElementById("playground-content")?.focus({ preventScroll: true });
  }

  if (sidebarPreview) {
    return (
      <div className={`playground min-h-svh bg-background text-foreground ${scope}`}
        data-gallery-accent={activeAccent}>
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
      <SidebarProvider className={`playground block min-h-0 bg-background text-foreground ${scope}`}
        data-gallery-accent={activeAccent}>
        <PortalBoundary>
          <TooltipProvider>
            <a className="playground-skip" href="#playground-content">Skip to content</a>
            <div className="grid h-dvh grid-cols-1 grid-rows-[auto_minmax(0,1fr)]">
              <Header theme={theme} navigate={navigate} />
              <div className="flex min-h-0 [--sidebar-width:15rem]">
                <CatalogSidebar page={page} navigate={navigate} />
                <SidebarInset className="playground-content min-w-0" aria-labelledby="playground-title"
                  data-component={page.view === "component" ? page.name : undefined}>
                  <div className="playground-page-header">
                    <div>
                      <h1 id="playground-title">{title}</h1>
                      {page.view === "gallery" && <p>Explore interactive examples built with Base UI and Nova.</p>}
                    </div>
                    {page.view !== "introduction" && (
                      <div className="flex flex-wrap items-center gap-1">
                        <OnThisPage />
                        {page.view === "component" && <>
                          <a className={buttonVariants({ variant: "link", size: "sm" })} href="#api-reference">API Reference</a>
                          <a className={buttonVariants({ variant: "link", size: "sm" })} href={documentation(page.name)}>
                            Documentation <ArrowUpRightIcon data-icon="inline-end" />
                          </a>
                        </>}
                      </div>
                    )}
                  </div>
                  <div className="playground-scroll">
                    <div id="playground-content" tabIndex={-1} className="playground-page">
                      {page.view === "introduction" && <Introduction mode={mode} repository={repository} navigate={navigate} />}
                      {page.view === "gallery" && <Suspense fallback={<GallerySkeleton />}><Gallery /><RestoreFragment /></Suspense>}
                      {page.view === "component" && (
                        <div key={page.name} className="rounded-2xl bg-muted [&_[data-slot=example-content]]:rounded-xl [&_[data-slot=example-content]]:bg-background">
                          <Suspense fallback={page.name === "sidebar" ? <div className="p-3 sm:p-6"><SidebarSkeleton /></div> : <ExamplesSkeleton name={page.name} />}>
                            {page.name === "typography" && <TypographyGuide skin={skin} mode={mode} />}
                            <ComponentPage name={page.name} />
                            <RestoreFragment />
                          </Suspense>
                        </div>
                      )}
                      {page.view === "component" && (
                        <section className="mx-auto mt-12 max-w-5xl border-t pt-8" aria-labelledby="api-reference">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <ApiReferenceHeading key={page.name} />
                            <a className={buttonVariants({ variant: "link", size: "sm" })} href="#playground-content">Back to examples</a>
                          </div>
                          <Suspense fallback={<ReferenceSkeleton />}>
                            <ComponentReference key={page.name} name={page.name} />
                          </Suspense>
                        </section>
                      )}
                    </div>
                  </div>
                  <BackToTop />
                </SidebarInset>
              </div>
            </div>
            <Toaster theme={mode} />
          </TooltipProvider>
        </PortalBoundary>
      </SidebarProvider>
    </ThemeProvider>
  );
}
