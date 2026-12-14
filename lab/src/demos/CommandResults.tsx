import { useRef, type ReactNode } from "react"
import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { CommandInput, CommandList } from "@/components/ui/command"
import { ScrollArea } from "@/components/ui/scroll-area"

export function CommandResults({ placeholder, children }: { placeholder: string; children: ReactNode }) {
  const results = useRef<HTMLDivElement>(null)

  return (
    <>
      <CommandInput
        placeholder={placeholder}
        onValueChange={() => results.current?.scrollIntoView({ block: "start" })}
      />
      <ScrollArea className="*:data-[slot=scroll-area-viewport]:max-h-[min(18rem,calc(66dvh-3.5rem))]">
        {/* Recalculate the thumb when filtering changes the list but not the viewport. */}
        <ScrollAreaPrimitive.Content ref={results} className="data-[has-overflow-y]:pe-2.5">
          <CommandList className="max-h-none overflow-visible">{children}</CommandList>
        </ScrollAreaPrimitive.Content>
      </ScrollArea>
    </>
  )
}
