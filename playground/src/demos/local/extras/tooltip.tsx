import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Example, ExampleWrapper } from "@/demos/example"

export default function TooltipExamples() {
  return (
    <ExampleWrapper className="min-h-0">
      <Example fluent title="Inverted appearance (Fluent)">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>
            Show inverted tooltip
          </TooltipTrigger>
          <TooltipContent className="fluent-tooltip-inverted">
            Add to library
          </TooltipContent>
        </Tooltip>
      </Example>
    </ExampleWrapper>
  )
}
