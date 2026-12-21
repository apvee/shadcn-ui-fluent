import { useId, useState, type CSSProperties } from "react"
import { FolderIcon, InboxIcon, LayoutGridIcon, PlusIcon, StarIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { usePreviewRail } from "@/demos/SidebarPreviewRail"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupLabel,
  SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem,
  SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider,
  SidebarSeparator, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar"
import { SidebarPanel } from "@/demos/SidebarPanel"

type Layout = "right" | "fixed" | "controlled"

export function SidebarExamples({ layout }: { layout: Layout }) {
  const id = useId()
  const [open, setOpen] = useState(true)
  const { rail, railSwitch } = usePreviewRail()
  const [width, setWidth] = useState("16rem")
  const [page, setPage] = useState("Inbox")
  const right = layout === "right"
  const fixed = layout === "fixed"
  return (
    <SidebarProvider
      open={open} onOpenChange={setOpen}
      style={{ "--sidebar-width": fixed ? "min(44vw, 16rem)" : width } as CSSProperties}
    >
      <Sidebar
        side={right ? "right" : "left"} collapsible={fixed ? "none" : "offcanvas"}
        className={fixed ? "h-auto shrink-0 border-r" : undefined}
      >
        <WorkspaceMenu page={page} onSelect={setPage} loading={layout === "controlled"} />
        {!fixed && rail}
      </Sidebar>
      <SidebarInset className={right ? "order-first min-w-0" : "min-w-0"}>
        <header className="flex flex-wrap items-center gap-2 border-b p-3 text-sm">
          {!fixed && <SidebarTrigger aria-label="Toggle workspace sidebar" className={right ? "order-last ms-auto" : ""} />}
          Workspace
          {!fixed && (
            <div className="ms-auto hidden flex-wrap items-center gap-x-5 gap-y-2 md:flex">
              {railSwitch}
              {layout === "controlled" && (
                <Label htmlFor={id}>
                  Width
                  <NativeSelect id={id} value={width} onChange={event => setWidth(event.target.value)}>
                    {["12rem", "16rem", "20rem"].map(size => <NativeSelectOption key={size} value={size}>{size}</NativeSelectOption>)}
                  </NativeSelect>
                </Label>
              )}
            </div>
          )}
        </header>
        <SidebarPanel key={page} title={page} />
      </SidebarInset>
    </SidebarProvider>
  )
}

function WorkspaceMenu({ page, onSelect, loading }: { page: string; onSelect: (name: string) => void; loading: boolean }) {
  const { setOpenMobile } = useSidebar()
  const [projects, setProjects] = useState(["Design system", "Website", "Mobile app"])
  function select(name: string) {
    onSelect(name)
    setOpenMobile(false)
  }

  return (
    <>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" variant="outline" isActive={page === "Inbox"} onClick={() => select("Inbox")}>
              <InboxIcon /><span>Inbox</span>
            </SidebarMenuButton>
            <SidebarMenuBadge>4</SidebarMenuBadge>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={page === "Overview"} onClick={() => select("Overview")}>
                <LayoutGridIcon /><span>Overview</span>
              </SidebarMenuButton>
              <SidebarMenuSub>
                {(["Today", "This week"] as const).map((name, i) => (
                  <SidebarMenuSubItem key={name}>
                    <SidebarMenuSubButton size={i === 0 ? "sm" : "md"} render={<button />}
                      isActive={page === name} onClick={() => select(name)}>{name}</SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={page === "Starred"} onClick={() => select("Starred")}>
                <StarIcon /><span>Starred</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarSeparator />
        <SidebarGroup>
          <SidebarGroupLabel>Projects</SidebarGroupLabel>
          <SidebarGroupAction aria-label="Add project" onClick={() => {
            const name = "Project " + (projects.length + 1)
            setProjects([...projects, name])
            select(name)
          }}><PlusIcon /></SidebarGroupAction>
          <SidebarMenu>
            {projects.map(name => (
              <SidebarMenuItem key={name}>
                <SidebarMenuButton size="sm" isActive={page === name} onClick={() => select(name)}>
                  <FolderIcon /><span>{name}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {loading && (
          <SidebarGroup>
            <SidebarGroupLabel>Loading projects</SidebarGroupLabel>
            <SidebarMenu aria-busy="true">
              <SidebarMenuItem><SidebarMenuSkeleton showIcon /></SidebarMenuItem>
              <SidebarMenuItem><SidebarMenuSkeleton /></SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="px-4 py-3 text-xs text-muted-foreground">{projects.length} projects</SidebarFooter>
    </>
  )
}

export default SidebarExamples
