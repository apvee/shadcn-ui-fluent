import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Example, ExampleWrapper } from "@/demos/example"

const positions = [
  ["top-left", "Top left"],
  ["top-center", "Top center"],
  ["top-right", "Top right"],
  ["bottom-left", "Bottom left"],
  ["bottom-center", "Bottom center"],
  ["bottom-right", "Bottom right"],
] as const

function showLoading() {
  const id = toast.loading("Generating report…")
  window.setTimeout(() => toast.dismiss(id), 2800)
}

function showPromise(succeeds: boolean) {
  toast.promise(new Promise<void>((resolve, reject) => {
    window.setTimeout(() => {
      if (succeeds) resolve()
      else reject(new Error("The export service is unavailable."))
    }, 1400)
  }), {
    loading: "Exporting report…",
    success: "Report exported",
    error: "The export service is unavailable",
  })
}

export default function SonnerExamples() {
  return (
    <ExampleWrapper className="min-h-0">
      <Example title="Types">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => toast.success("Changes saved")}>Success</Button>
          <Button variant="outline" onClick={() => toast.info("A new report is available")}>Info</Button>
          <Button variant="outline" onClick={() => toast.warning("Storage is almost full")}>Warning</Button>
          <Button variant="outline" onClick={() => toast.error("Upload failed")}>Error</Button>
          <Button variant="outline" onClick={showLoading}>Loading</Button>
        </div>
      </Example>
      <Example fluent title="Inverted appearance (Fluent)">
        <Button variant="outline" onClick={() => toast("Report is ready", {
          description: "Find the export in Downloads.",
          className: "fluent-toast-inverted",
        })}>Show inverted</Button>
      </Example>
      <Example title="Promise">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => showPromise(true)}>Simulate success</Button>
          <Button variant="outline" onClick={() => showPromise(false)}>Simulate failure</Button>
        </div>
      </Example>
      <Example title="Positions" containerClassName="md:col-span-2">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {positions.map(([position, label]) => (
            <Button key={position} variant="outline" onClick={() => toast(label, { position })}>
              {label}
            </Button>
          ))}
        </div>
      </Example>
    </ExampleWrapper>
  )
}
