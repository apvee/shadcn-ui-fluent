import { PlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Example, ExampleWrapper } from "@/demos/example"

const variants = [
  ["default", "Default"],
  ["secondary", "Secondary"],
  ["outline", "Outline"],
  ["ghost", "Ghost"],
  ["destructive", "Destructive"],
  ["link", "Link"],
] as const

const sizes = [
  ["xs", "Extra small"],
  ["sm", "Small"],
  ["default", "Default"],
  ["lg", "Large"],
  ["icon-xs", "Extra small icon"],
  ["icon-sm", "Small icon"],
  ["icon", "Default icon"],
  ["icon-lg", "Large icon"],
] as const

export default function ButtonDisabledExample() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example title="Disabled Variants & Sizes">
        {sizes.map(([size, sizeLabel]) => (
          <div className="flex flex-col gap-2" key={size}>
            <p className="text-sm text-muted-foreground">{sizeLabel}</p>
            <div className="flex flex-wrap items-center gap-2">
              {variants.map(([variant, label]) => (
                <Button key={variant} variant={variant} size={size} disabled>
                  {size.startsWith("icon") ? (
                    <>
                      <PlusIcon aria-hidden="true" />
                      <span className="sr-only">{label}</span>
                    </>
                  ) : label}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </Example>
    </ExampleWrapper>
  )
}
