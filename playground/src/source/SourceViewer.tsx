import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, FileCode2Icon, Maximize2Icon, Minimize2Icon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { highlightCode } from "@/lib/highlighter";
import { loadSource } from "./sources";

type Source = Awaited<ReturnType<typeof loadSource>>;

const Code = memo(function Code({ source, full }: { source: Source; full: boolean }) {
  const pre = useRef<HTMLPreElement>(null);
  const text = full ? source.code : source.snippet;
  const [lines, setLines] = useState<ReactNode[]>();
  useEffect(() => {
    let current = true;
    highlightCode(text, "tsx").then(result => {
      if (current && result) setLines(result);
    }).catch(() => { /* Keep the plain text available if highlighting fails. */ });
    return () => { current = false; };
  }, [text]);
  useLayoutEffect(() => {
    if (!pre.current) return;
    const target = pre.current.querySelector<HTMLElement>("[data-highlighted]");
    pre.current.scrollTop = target ? target.offsetTop - 48 : 0;
  }, [lines]);

  return (
    <pre ref={pre} data-source-code="" dir="ltr" aria-label="TSX source" tabIndex={0}
      className="relative max-h-96 overflow-auto py-2 text-xs leading-5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
      <code>{(lines ?? text.split(/\r?\n/)).map((line, index) => {
        const number = index + 1;
        const selected = full && number >= source.start && number <= source.end;
        return (
          <span key={index} data-highlighted={selected || undefined}
            className="block min-h-5 border-s-2 border-transparent ps-14 pe-3 -indent-12 whitespace-pre-wrap [overflow-wrap:anywhere] data-highlighted:border-primary data-highlighted:bg-primary/5">
            <span aria-hidden="true" className="inline-block w-12 pe-3 text-end indent-0 text-muted-foreground tabular-nums select-none">{number}</span>{line}
          </span>
        );
      })}</code>
    </pre>
  );
});

export default function SourceViewer({ file, title, usage, close }: {
  file: string; title: string; usage?: string; close: () => void;
}) {
  const [source, setSource] = useState<Source>();
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState("example");
  const [feedback, setFeedback] = useState("");
  const viewer = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [inlineHeight, setInlineHeight] = useState<number>();
  const expanded = inlineHeight !== undefined;

  useEffect(() => {
    let current = true;
    loadSource(file, title, usage).then(result => {
      if (current) setSource(result);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [file, title, usage]);
  useEffect(() => {
    if (feedback) {
      const timeout = setTimeout(() => setFeedback(""), 2200);
      return () => clearTimeout(timeout);
    }
  }, [feedback]);
  useLayoutEffect(() => {
    const section = viewer.current?.closest("[data-source-file]");
    if ((source || failed) && section?.matches(":focus-within")) {
      section.scrollIntoView({ block: "nearest" });
    }
  }, [source, failed]);

  async function copy() {
    if (!source) return;
    try {
      await navigator.clipboard.writeText(view === "file" ? source.code : source.snippet);
      setFeedback("Copied");
    } catch {
      setFeedback("Select the code to copy it manually.");
    }
  }

  // Promote the same DOM to the top layer. Leave its space in the grid to avoid a page jump.
  function resize() {
    const dialog = viewer.current!;
    setInlineHeight(expanded ? undefined : dialog.offsetHeight);
    dialog.close();
    if (expanded) dialog.show();
    else dialog.showModal();
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <div style={{ height: inlineHeight }}>
      <dialog ref={viewer} open role={expanded ? "dialog" : "presentation"}
        aria-label={expanded ? title + " source code" : undefined}
        className="playground-source bg-card text-card-foreground modal:rounded-xl modal:border modal:shadow-lg backdrop:bg-black/50"
        onCancel={event => { event.preventDefault(); resize(); }}
        onKeyDown={event => {
          if (expanded && event.key === "Escape") event.stopPropagation();
        }}
        onClick={event => {
          if (expanded && event.target === event.currentTarget) resize();
        }}>
        <Tabs className="min-w-0 gap-0" value={view}
          onValueChange={value => {
            setView(value);
            setFeedback("");
          }}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2.5">
            <TabsList aria-label="Source range">
              <TabsTrigger value="example">Example</TabsTrigger>
              <TabsTrigger value="file">Full file</TabsTrigger>
            </TabsList>
            <div className="ms-auto flex items-center gap-1">
              <Button size="sm" variant="outline" aria-label="Copy code" disabled={!source} onClick={copy}>
                {feedback === "Copied" ? <CheckIcon /> : <CopyIcon />}
                <span className="max-sm:sr-only">{feedback === "Copied" ? feedback : "Copy"}</span>
              </Button>
              <Button ref={toggle} variant="ghost" size="icon-sm" aria-label={expanded ? "Restore code" : "Expand code"}
                onClick={resize}>
                {expanded ? <Minimize2Icon /> : <Maximize2Icon />}
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Close source" onClick={() => {
                if (expanded) viewer.current?.close();
                close();
              }}><XIcon /></Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 pt-3 text-xs">
            <FileCode2Icon className="size-4 text-primary" aria-hidden="true" />
            <code className="[overflow-wrap:anywhere]">{file.split("/").at(-1)}</code>
            {source && <span className="ms-auto text-muted-foreground">
              {view === "file" ? `Playground source · L${source.start}–${source.end}`
                : source.needsHelpers ? "Uses Playground helpers" : "Reusable TSX"}
            </span>}
          </div>
          <div role="status" className={feedback && feedback !== "Copied" ? "p-3 text-sm" : "sr-only"}>{feedback}</div>
          {["example", "file"].map(value => (
            <TabsContent key={value} value={value} tabIndex={-1}>
              {source ? <Code source={source} full={value === "file"} />
                : <p role="status" className="p-3 text-sm">{failed ? "Unable to load source. Reload the page to try again." : "Loading source…"}</p>}
            </TabsContent>
          ))}
        </Tabs>
      </dialog>
    </div>
  );
}
