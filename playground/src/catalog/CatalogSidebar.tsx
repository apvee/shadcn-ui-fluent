import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { SearchIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Kbd } from "@/components/ui/kbd";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useDirection } from "@/components/ui/direction";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { componentNames } from "../demos/catalog";
import { getHref, label, searchComponents, views, type Navigate, type Page } from "./navigation";

export function CatalogSidebar({ page, navigate }: {
  page: Page;
  navigate: Navigate;
}) {
  const { openMobile, setOpenMobile } = useSidebar();
  const direction = useDirection();
  const slot = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(true);
  const [search, setSearch] = useState("");
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const names = searchComponents(search);

  // CSS allocates a column when the catalog fits. Only the choice of a
  // permanent sidebar or an accessible, portalled sheet needs React.
  useLayoutEffect(() => {
    const column = slot.current!;
    const sync = () => {
      const needsSheet = column.clientWidth === 0;
      if (needsSheet && column.contains(document.activeElement)) {
        document.querySelector<HTMLElement>(".playground-catalog-trigger")?.focus();
      }
      setCompact(needsSheet);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(column);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setOpenMobile(false);
  }, [page, compact, setOpenMobile]);

  useEffect(() => {
    // History navigation can land on a component excluded by the current filter.
    if (page.view === "component") {
      setSearch(value => searchComponents(value).includes(page.name) ? value : "");
    }
  }, [page]);

  useEffect(() => {
    const active = list?.querySelector('[aria-current="page"]');
    if (!list || !active) return;
    // The mobile sheet mounts its list on open. Observe its size, not manual scrolling.
    const observer = new ResizeObserver(() => active.scrollIntoView({ block: "nearest" }));
    observer.observe(list);
    return () => observer.disconnect();
  }, [list, page, search]);

  useEffect(() => {
    // The provider's window shortcut uses viewport width. Route it to the
    // sheet only when compact, without changing the desktop sidebar cookie.
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.defaultPrevented) return;
      if (event.key === "b") {
        event.stopPropagation();
        if (compact) {
          event.preventDefault();
          setOpenMobile(!openMobile);
        }
      }
      if (event.key.toLowerCase() !== "k" || event.isComposing) return;
      if (event.target instanceof HTMLElement && event.target !== input.current &&
        event.target.closest('input, textarea, select, [contenteditable=true], [role=dialog], [role=alertdialog]')) return;
      event.preventDefault();
      if (compact && !openMobile) setOpenMobile(true);
      else input.current?.select();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [compact, openMobile, setOpenMobile]);

  function move(event: ReactKeyboardEvent) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!list || !["Escape", "Enter", "ArrowDown", "ArrowUp"].includes(event.key)) return;
    const links = Array.from(list.getElementsByTagName("a"));
    const index = links.findIndex(link => link === event.target);
    if (event.target !== input.current && index < 0) return;
    if (event.key === "Escape" && (search || index >= 0)) {
      event.preventDefault();
      event.stopPropagation();
      setSearch("");
      input.current?.focus();
    } else if (event.key === "Enter" && index < 0 && search.trim()) {
      event.preventDefault();
      links[0]?.click();
    } else if (links.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? index + 1 : index <= 0 ? links.length - 1 : index - 1;
      links[next % links.length].focus();
    }
  }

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

  const catalog = (
    <nav aria-label="Catalog" onKeyDown={move} className="flex min-h-0 flex-1 flex-col">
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
            ref={input}
            autoFocus={!compact && openMobile}
            aria-keyshortcuts="Meta+k Control+k"
            type="search"
            aria-label="Search components"
            placeholder="Search"
            value={search}
            onChange={(event) => {
              setSearch(event.currentTarget.value);
              list?.scrollTo(0, 0);
            }}
          />
          {!search && <InputGroupAddon align="inline-end" aria-hidden="true">
            <Kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</Kbd>
          </InputGroupAddon>}
        </InputGroup>
      </SidebarHeader>
      <SidebarContent ref={setList} className="playground-catalog-list overscroll-contain">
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
  );

  return (
    <div className="playground-catalog" ref={slot}>
      {compact ? (
        <Sheet open={openMobile} onOpenChange={setOpenMobile}>
          <SheetContent side={direction === "rtl" ? "right" : "left"} initialFocus={input}
            className="gap-0 bg-sidebar text-sidebar-foreground data-[side=left]:w-[min(100%,18rem)] data-[side=right]:w-[min(100%,18rem)]">
            <SheetTitle className="sr-only">Catalog</SheetTitle>
            <div className="flex min-h-0 flex-1 pt-12">{catalog}</div>
          </SheetContent>
        </Sheet>
      ) : <Sidebar collapsible="none" className="p-2 pt-0">{catalog}</Sidebar>}
    </div>
  );
}
