import { useEffect, useState } from "react";
import { SearchIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { componentNames } from "./demos/catalog";
import { getHref, label, views, type Navigate, type Page } from "./navigation";

export function CatalogSidebar({ page, navigate }: {
  page: Page;
  navigate: Navigate;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const [search, setSearch] = useState("");
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const query = search.trim().toLowerCase();
  const names = componentNames.filter(name => label(name).toLowerCase().includes(query));

  useEffect(() => {
    setOpenMobile(false);
  }, [page, isMobile, setOpenMobile]);

  useEffect(() => {
    // History navigation can land on a component excluded by the current filter.
    if (page.view === "component") {
      setSearch(value => label(page.name).toLowerCase().includes(value.trim().toLowerCase()) ? value : "");
    }
  }, [page]);

  useEffect(() => {
    const active = list?.querySelector('[aria-current="page"]');
    if (!list || !active) return;
    // The mobile sheet mounts its list on open. Observe its size, not manual scrolling.
    const observer = new ResizeObserver(() => active.scrollIntoView({ block: "nearest" }));
    observer.observe(list);
    return () => observer.disconnect();
  }, [list, page, query]);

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
    <Sidebar variant="inset" className="top-14 h-auto pt-0">
      <nav aria-label="Catalog" className="flex min-h-0 flex-1 flex-col">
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
                list?.scrollTo(0, 0);
              }}
            />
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
    </Sidebar>
  );
}
