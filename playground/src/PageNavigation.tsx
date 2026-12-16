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
    if (target?.matches("[data-example-title], #api-reference")) {
      target.scrollIntoView();
      target.focus({ preventScroll: true });
    }
  }, []);
  return null;
}

type Entry = { id: string; title: string; fluent: boolean; current: boolean };

export function OnThisPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  function readExamples(open: boolean) {
    if (!open) return;
    // Read only when opening so dynamically rendered and skin-specific examples stay in sync.
    const nodes = document.querySelectorAll<HTMLElement>("#playground-content [data-example-title], #api-reference");
    const visible = [];
    let current: HTMLElement | undefined;
    let currentTop = -Infinity;
    let offset = 0;
    for (const node of nodes) {
      const rect = node.getClientRects()[0];
      if (!rect) continue;
      if (!visible.length) offset = parseFloat(getComputedStyle(node).scrollMarginTop) + 4;
      visible.push(node);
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
    const update = () => setVisible(window.scrollY > window.innerHeight * 0.6);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  if (!visible) return null;
  return (
    <a href="#playground-content" aria-label="Back to top"
      className={buttonVariants({ variant: "outline", size: "sm", className: "fixed end-5 bottom-5 z-20 shadow-md" })}>
      <ArrowUpIcon /><span className="max-sm:sr-only">Back to top</span>
    </a>
  );
}
