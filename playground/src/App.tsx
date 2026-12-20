import { useEffect } from "react";
import { AsyncSection } from "./components/AsyncSection";
import { FluentProvider } from "@fluentui/react-components";
import { galleryThemes } from "./theme/providerThemes";
import { ArrowUpRightIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DirectionProvider } from "@/components/ui/direction";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { SidebarExamples } from "./demos/ComponentPage";
import { CatalogSidebar } from "./catalog/CatalogSidebar";
import { BackToTop, OnThisPage } from "./catalog/PageNavigation";
import { Header, playgroundTitle } from "./catalog/Header";
import { label, views } from "./catalog/navigation";
import { useCatalogNavigation } from "./catalog/useCatalogNavigation";
import { CatalogContent } from "./catalog/CatalogContent";
import { CatalogDocument } from "./theme/CatalogDocument";
import { usePlaygroundTheme } from "./theme/usePlaygroundTheme";
import { SidebarSkeleton } from "./components/LoadingSkeletons";
import { documentation } from "./reference/sources";
import "./catalog/layout.css";

const sidebarPreview = new URLSearchParams(location.search).get("sidebar-preview");

export default function App() {
  const theme = usePlaygroundTheme(sidebarPreview);
  const { skin, mode, activeAccent, direction } = theme;
  const palette = activeAccent && galleryThemes[activeAccent][mode];
  const scope = `${skin === "fluent" ? "fluent" : ""} ${mode === "dark" ? "dark" : ""}`;
  const { page, navigate, content: contentRef } = useCatalogNavigation();
  const title = page.view === "component" ? label(page.name) : views[page.view];

  useEffect(() => {
    const section = sidebarPreview ? "Sidebar · " + sidebarPreview : page.view === "introduction" ? "" : title;
    document.title = section ? `${section} · ${playgroundTitle}` : playgroundTitle;
  }, [page.view, title]);

  const content = sidebarPreview ? (
    <div className={`playground min-h-svh bg-background text-foreground ${scope}`}
      data-gallery-accent={activeAccent}>
      <TooltipProvider>
        <AsyncSection fallback={<SidebarSkeleton />}><SidebarExamples preview={sidebarPreview} /></AsyncSection>
      </TooltipProvider>
    </div>
  ) : (
    <SidebarProvider className={`playground block min-h-0 bg-background text-foreground ${scope}`}
      data-gallery-accent={activeAccent}>
      <TooltipProvider>
        <a className="playground-skip" href="#playground-content">Skip to content</a>
        <div className="playground-shell grid h-dvh grid-cols-1 grid-rows-[auto_minmax(0,1fr)]">
          <Header theme={theme} navigate={navigate} />
          <div className="flex min-h-0">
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
                <div ref={contentRef} id="playground-content" tabIndex={-1} className="playground-page">
                  <CatalogContent page={page} mode={mode} navigate={navigate} />
                </div>
              </div>
              <BackToTop />
            </SidebarInset>
          </div>
        </div>
        <Toaster theme={mode} />
      </TooltipProvider>
    </SidebarProvider>
  );

  return (
    <FluentProvider theme={palette} dir={direction} applyStylesToPortals={false}>
      <CatalogDocument mode={mode} fluent={!!palette} />
      <DirectionProvider direction={direction}>{content}</DirectionProvider>
    </FluentProvider>
  );
}
