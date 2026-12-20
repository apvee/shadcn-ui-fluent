import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Example, ExampleWrapper } from "../demos/example";
import { SkeletonLoading } from "../demos/preview/cards/skeleton-loading";

function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" data-page-loading="" className="motion-reduce:[&_[data-slot=skeleton]]:animate-none">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

const singleColumn = new Set([
  "accordion", "alert", "badge", "button", "carousel", "code-block", "data-table",
  "date-picker", "navigation-menu", "typography",
]);

export function ExamplesSkeleton({ name }: { name: string }) {
  const wide = singleColumn.has(name);
  return (
    <Loading label="Loading examples…">
      <ExampleWrapper className={wide ? "md:grid-cols-1" : undefined}>
        {Array.from({ length: wide ? 3 : 6 }, (_, index) => (
          <div className="mx-auto w-full max-w-lg min-w-0 lg:max-w-none" key={index}>
            <div className="flex h-9 items-center px-1.5">
              <Skeleton className="h-3 w-24 bg-foreground/10" />
            </div>
            <Example className="justify-center gap-3">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-8 w-28" />
            </Example>
          </div>
        ))}
      </ExampleWrapper>
    </Loading>
  );
}

export function GallerySkeleton() {
  return (
    <Loading label="Loading gallery…">
      <div className="playground-gallery">
        {Array.from({ length: 12 }, (_, index) => (
          <div className="playground-gallery-item" key={index}><SkeletonLoading /></div>
        ))}
      </div>
    </Loading>
  );
}

export function ProviderSkeleton() {
  return <Loading label="Loading example…"><SkeletonLoading /></Loading>;
}

export function SidebarSkeleton() {
  return (
    <Loading label="Loading sidebar…">
      <div className="flex min-h-[65dvh] rounded-xl bg-background">
        <div className="hidden w-1/4 max-w-64 space-y-5 border-e p-5 md:block">
          <Skeleton className="mb-8 h-8 w-full" />
          {Array.from({ length: 7 }, (_, index) => <Skeleton className="h-4 w-3/4" key={index} />)}
        </div>
        <div className="flex-1 space-y-5 p-6">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
    </Loading>
  );
}

export function ReferenceSkeleton() {
  return (
    <Loading label="Loading reference…">
      <div className="mt-4 space-y-5">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-8 w-full max-w-sm" />
        {Array.from({ length: 3 }, (_, index) => (
          <div className="flex items-center justify-between border-b py-3" key={index}>
            <Skeleton className="h-4 w-36" />
            <Skeleton className="size-4" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
