import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowUpIcon, ChevronDownIcon, ListIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ExampleTitle({ title, fluent }: { title: string; fluent: boolean }) {
  if (!fluent) return title;
  const text = title.replace(/^Fluent /, "").replace(/^./, c => c.toUpperCase()).replace(/ \(Fluent\)$/, "");
  return (
    <>
      {text}
      <Badge variant="outline" className="gap-1 rounded-md border-primary/20 bg-primary/5 px-1.5 text-primary">
        <img src={import.meta.env.BASE_URL + "favicon.svg"} width={12} height={12} alt="" /> Fluent
      </Badge>
    </>
  );
}

// Native fragment navigation can run before React has committed the lazy examples.
export function RestoreFragment() {
  useLayoutEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches("[data-example-title]")) {
      target.scrollIntoView();
      target.focus({ preventScroll: true });
    }
  }, []);
  return null;
}

// Examples and the API load independently. A native fragment jump can hit
// the end of the skeleton before the heading can reach its scroll margin.
export function ApiReferenceHeading() {
  useLayoutEffect(() => {
    const heading = document.getElementById("api-reference")!;
    const page = document.getElementById("playground-content")!;
    const inset = page.closest<HTMLElement>(".playground-scroll")!;
    let pending: AbortController | undefined;
    let position: number;
    let height: number;
    const observer = new ResizeObserver(() => {
      if (location.hash !== "#api-reference" || document.activeElement !== heading) return stop();
      heading.scrollIntoView();
      position = inset.scrollTop;
      height = inset.scrollHeight;
      if (!page.querySelector("[data-page-loading]")) stop();
    });
    const stop = () => {
      observer.disconnect();
      pending?.abort();
      pending = undefined;
    };
    const start = () => {
      if (location.hash !== "#api-reference" || !page.querySelector("[data-page-loading]")) return;
      pending = new AbortController();
      const { signal } = pending;
      heading.addEventListener("blur", stop, { signal });
      for (const event of ["wheel", "pointerdown", "keydown", "touchstart"]) {
        window.addEventListener(event, stop, { signal, capture: true, passive: true });
      }
      // Native scrollbar drags can scroll without a pointer event on the page.
      inset.addEventListener("scroll", () => {
        if (height === inset.scrollHeight && position !== inset.scrollTop) stop();
      }, { signal });
      observer.observe(page);
    };
    heading.addEventListener("focus", start);
    if (location.hash === "#api-reference") {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView();
    }
    return () => {
      heading.removeEventListener("focus", start);
      stop();
    };
  }, []);
  return <h2 id="api-reference" tabIndex={-1} className="text-2xl font-semibold">API Reference</h2>;
}

type Entry = { id: string; title: string; fluent: boolean; current: boolean };

export function OnThisPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  function readExamples(open: boolean) {
    if (!open) return;
    // Read only when opening so dynamically rendered and skin-specific examples stay in sync.
    const inset = document.querySelector<HTMLElement>(".playground-scroll")!;
    const nodes = inset.querySelectorAll<HTMLElement>("[data-example-title], #api-reference");
    const visible = [];
    let current: HTMLElement | undefined;
    let currentTop = -Infinity;
    const { top, bottom } = inset.getBoundingClientRect();
    const atEnd = inset.scrollHeight - inset.clientHeight - inset.scrollTop < 1;
    let offset = 0;
    for (const node of nodes) {
      const rect = node.getClientRects()[0];
      if (!rect) continue;
      if (!visible.length) offset = top + parseFloat(getComputedStyle(node).scrollMarginTop) + 4;
      visible.push(node);
      if (atEnd && node.id === "api-reference" && location.hash === "#api-reference" &&
          rect.top >= top && rect.bottom <= bottom) {
        current = node;
        break;
      }
      if (rect.top <= offset && (rect.top > currentTop || (rect.top === currentTop && location.hash === "#" + node.id))) {
        current = node;
        currentTop = rect.top;
      }
    }
    current ??= visible[0];
    setEntries(visible.map(node => ({
      id: node.id, title: node.dataset.exampleTitle ?? "API Reference",
      fluent: node.hasAttribute("data-fluent-example"), current: node === current,
    })));
  }
  return (
    <DropdownMenu modal={false} onOpenChange={readExamples}>
      <DropdownMenuTrigger render={<Button className="playground-index-trigger" variant="outline" size="sm" />}>
        <ListIcon /> On this page <ChevronDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-80 w-64 max-w-[90vw]" aria-label="On this page">
        {entries.map(({ id, title, fluent, current }) => (
          <DropdownMenuItem key={id} render={<a href={"#" + id} />}
            aria-current={current ? "location" : undefined}
            className={`aria-[current=location]:bg-accent ${id === "api-reference" ? "mt-1 border-t" : ""}`}>
            <ExampleTitle title={title} fluent={fluent} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const inset = document.querySelector<HTMLElement>(".playground-scroll")!;
    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = inset;
      const remaining = scrollHeight - clientHeight - scrollTop;
      // Round off subpixel differences at the ends of the scroll range.
      const opacity = (distance: number) => distance < 1 ? "0" : String(Math.min(1, distance / 16));
      inset.style.setProperty("--fade-top", opacity(scrollTop));
      inset.style.setProperty("--fade-bottom", opacity(remaining));
      setVisible(scrollTop > clientHeight * 0.6);
    };
    update();
    inset.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(inset);
    observer.observe(document.getElementById("playground-content")!);
    return () => {
      inset.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  if (!visible) return null;
  return (
    <a href="#playground-content" aria-label="Back to top"
      className={buttonVariants({ variant: "outline", size: "sm", className: "fixed end-5 bottom-5 z-20 shadow-md" })}>
      <ArrowUpIcon /><span className="max-sm:sr-only">Back to top</span>
    </a>
  );
}
