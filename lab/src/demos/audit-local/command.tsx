import { FileIcon, PencilIcon } from "lucide-react"

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Example, ExampleWrapper } from "@/demos/example"

export default function CommandDisabledExample() {
  return (
    <ExampleWrapper>
      <Example title="Disabled Command">
        <Command className="border">
          <CommandInput placeholder="Search document actions..." />
          <CommandList>
            <CommandEmpty>No actions found.</CommandEmpty>
            <CommandGroup heading="Document actions">
              <CommandItem>
                <FileIcon />
                View document
              </CommandItem>
              <CommandItem disabled>
                <PencilIcon />
                Edit document
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </Example>
    </ExampleWrapper>
  )
}
