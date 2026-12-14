import { useEffect, useId, useState } from "react"
import { Label } from "@/components/ui/label"
import { SidebarRail, useSidebar } from "@/components/ui/sidebar"
import { Switch } from "@/components/ui/switch"

export function RailSwitch({ checked, onCheckedChange, disabled = false }: {
  checked: boolean
  onCheckedChange: (enabled: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <Label htmlFor={id} className="whitespace-nowrap has-disabled:opacity-50">
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
      Bordo cliccabile
    </Label>
  )
}

function DesktopRail() {
  const { isMobile } = useSidebar()
  return isMobile ? null : <SidebarRail />
}

export function usePreviewRail() {
  const frame = window.frameElement
  const [enabled, setEnabled] = useState(() =>
    (frame ? frame.getAttribute("data-rail") : new URLSearchParams(location.search).get("rail")) !== "off"
  )

  // Follow the host switch without reloading the preview or resetting its sidebar.
  useEffect(() => {
    if (!frame) return
    const sync = () => setEnabled(frame.getAttribute("data-rail") !== "off")
    const observer = new MutationObserver(sync)
    observer.observe(frame, { attributeFilter: ["data-rail"] })
    sync()
    return () => observer.disconnect()
  }, [frame])

  return {
    rail: enabled && <DesktopRail />,
    railSwitch: !frame && (
      <div className="hidden md:block">
        <RailSwitch checked={enabled} onCheckedChange={setEnabled} />
      </div>
    ),
  }
}
