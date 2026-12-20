import { lazy, Suspense, useContext, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CodeXmlIcon, LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { exampleAnchor } from "@/catalog/navigation";
import { Group, SourceFile } from "./context";

function SourceUnavailable({ close }: { close: () => void }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 p-4 text-sm">
      <span role="alert">Unable to load source. Reload the page to try again.</span>
      <button type="button" className="underline" onClick={close}>Close source</button>
    </div>
  );
}

const SourceViewer = lazy(() => import("./SourceViewer").catch(() => ({ default: SourceUnavailable })));

// Move keyboard navigation past the live demo, which may contain a whole iframe.
function focusViewer(section: HTMLElement | null) {
  section?.focus();
}

export function SourceGroup({ children }: { children: ReactNode }) {
  const [active, select] = useState<string | null>(null);
  return <Group value={{ active, select }}>{children}</Group>;
}

// Keep the trigger in the title and the viewer in the grid, outside the live example.
export function useExampleSource(title?: string, source?: string, existingId?: string, usage?: string) {
  const parent = useContext(SourceFile);
  const file = source ?? parent;
  const group = useContext(Group);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  if (!file || !title || !group) return {};
  const open = group.active === id;
  const anchor = { id: exampleAnchor(title, existingId), "data-example-title": title, tabIndex: -1 };
  const close = () => {
    group.select(null);
    trigger.current?.focus();
  };
  function onKeyDown(event: KeyboardEvent) {
    if (open && event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      close();
    }
  }
  async function copyLink() {
    const url = new URL(location.href);
    url.hash = anchor.id;
    try {
      await navigator.clipboard.writeText(url.href);
      toast.success("Link copied");
    } catch {
      window.prompt("Copy link to " + title, url.href);
    }
  }
  return {
    anchor,
    button: (
      <div className="flex items-center gap-0.5">
        <button type="button" aria-label={`Copy link to ${title}`} title="Copy link" onClick={copyLink}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-primary/10 hover:text-primary in-[.fluent]:hover:text-(--colorBrandForegroundLink) focus-visible:ring-2 focus-visible:ring-ring">
          <LinkIcon className="size-4" aria-hidden="true" />
        </button>
        <button type="button" ref={trigger} onKeyDown={onKeyDown} aria-expanded={open} aria-controls={open ? id : undefined}
          aria-label={`View source for ${title}`} onClick={() => group.select(open ? null : id)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-primary in-[.fluent]:text-(--colorBrandForegroundLink) hover:underline aria-expanded:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring">
          <CodeXmlIcon className="size-4" aria-hidden="true" /> View source
        </button>
      </div>
    ),
    panel: open && (
      <section id={id} ref={focusViewer} tabIndex={-1} onKeyDown={onKeyDown}
        aria-label={`${title} source code`} data-source-file={file}
        className="col-span-full min-w-0 scroll-mt-36 overflow-hidden rounded-xl border bg-card text-card-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <Suspense fallback={<p role="status" className="p-4 text-sm">Loading source…</p>}>
          <SourceViewer key={file + title} file={file} title={title} usage={usage} close={close} />
        </Suspense>
      </section>
    ),
  };
}
