import { SearchIcon } from "lucide-react"
import { useState } from "react"
import { DirectionProvider, useDirection } from "@/components/ui/direction"
import { Field, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Example, ExampleWrapper } from "@/demos/example"

function DirectionSearch() {
  const direction = useDirection()
  const searchLabel = direction === "rtl" ? "بحث" : "Search"

  return (
    <div dir={direction} lang={direction === "rtl" ? "ar" : "en"} className="grid gap-3">
      <InputGroup>
        <InputGroupInput aria-label={searchLabel} placeholder={searchLabel} />
        <InputGroupAddon><SearchIcon /></InputGroupAddon>
      </InputGroup>
      <output role="status" className="text-sm text-muted-foreground" dir="ltr" lang="en">
        Current direction <code>{direction}</code>
      </output>
    </div>
  )
}

export default function DirectionSwitcherExample() {
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr")

  return (
    <ExampleWrapper>
      <Example title="Change direction">
        <Field orientation="horizontal">
          <FieldLabel htmlFor="demo-preview-language">Preview language</FieldLabel>
          <NativeSelect
            id="demo-preview-language"
            value={direction}
            onChange={(event) => setDirection(event.currentTarget.value === "rtl" ? "rtl" : "ltr")}
          >
            <NativeSelectOption value="ltr">English</NativeSelectOption>
            <NativeSelectOption value="rtl">Arabic</NativeSelectOption>
          </NativeSelect>
        </Field>
        <DirectionProvider direction={direction}>
          <DirectionSearch />
        </DirectionProvider>
      </Example>
    </ExampleWrapper>
  )
}
