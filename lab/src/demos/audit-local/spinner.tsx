import { LoaderIcon } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Example, ExampleWrapper } from "@/demos/example"

const sizes = [
  { pixels: 12, className: "size-3" },
  { pixels: 16, className: "size-4" },
  { pixels: 24, className: "size-6" },
  { pixels: 32, className: "size-8" },
]

export default function SpinnerExamples() {
  return (
    <ExampleWrapper className="min-h-0">
      <Example title="Sizes">
        <div className="flex flex-wrap items-end gap-6">
          {sizes.map(({ pixels, className }) => (
            <figure className="grid justify-items-center gap-2" key={pixels}>
              <Spinner className={className} />
              <figcaption className="text-xs text-muted-foreground">{pixels} px</figcaption>
            </figure>
          ))}
        </div>
      </Example>
      <Example title="Custom loading icon">
        <LoaderIcon className="size-4 animate-spin" role="status" aria-label="Loading" />
      </Example>
    </ExampleWrapper>
  )
}
