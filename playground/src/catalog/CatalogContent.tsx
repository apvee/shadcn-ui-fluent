import { lazy } from "react";
import type { PlaygroundTheme } from "../theme/usePlaygroundTheme";
import type { Navigate, Page } from "./navigation";
import { repository } from "./Header";
import { ApiReferenceHeading, RestoreFragment } from "./PageNavigation";
import { ComponentPage } from "../demos/ComponentPage";
import { AsyncSection } from "../components/AsyncSection";
import { buttonVariants } from "../components/ui/button";
import { Introduction } from "../introduction/Introduction";
import { ExamplesSkeleton, GallerySkeleton, ReferenceSkeleton, SidebarSkeleton } from "../components/LoadingSkeletons";

const ComponentReference = lazy(() => import("../reference/ComponentReference"));
const Gallery = lazy(() => import("../demos/preview/Gallery"));

type CatalogContentProps = { page: Page; mode: PlaygroundTheme["mode"]; navigate: Navigate };

export function CatalogContent({ page, mode, navigate }: CatalogContentProps) {
  if (page.view === "introduction") return <Introduction mode={mode} repository={repository} navigate={navigate} />;
  if (page.view !== "component") {
    return <AsyncSection fallback={<GallerySkeleton />}><Gallery /><RestoreFragment /></AsyncSection>;
  }

  return (
    <>
      <div key={page.name} className="rounded-2xl bg-muted [&_[data-slot=example-content]]:rounded-xl [&_[data-slot=example-content]]:bg-background">
        <AsyncSection fallback={page.name === "sidebar" ? <div className="p-3 sm:p-6"><SidebarSkeleton /></div> : <ExamplesSkeleton name={page.name} />}>
          <ComponentPage name={page.name} />
          <RestoreFragment />
        </AsyncSection>
      </div>
      <section className="mx-auto mt-12 max-w-5xl border-t pt-8" aria-labelledby="api-reference">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ApiReferenceHeading key={page.name} />
          <a className={buttonVariants({ variant: "link", size: "sm" })} href="#playground-content">Back to examples</a>
        </div>
        {/* Preserve the skeleton's space during replacement so WebKit doesn't clamp scroll. */}
        <div className="flow-root min-h-[17rem]">
          <AsyncSection key={page.name} fallback={<ReferenceSkeleton />}>
            <ComponentReference name={page.name} />
          </AsyncSection>
        </div>
      </section>
    </>
  );
}
