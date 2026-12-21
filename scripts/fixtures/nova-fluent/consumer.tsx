import { useState } from "react"
import { teamsDarkTheme, webLightTheme } from "@fluentui/react-components"
import { FluentDocumentProvider } from "./src/components/fluent/FluentDocumentProvider"
import { FluentSectionProvider } from "./src/components/fluent/FluentSectionProvider"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"

function Editor({ onBrandChange }: { onBrandChange?: () => void }) {
  return (
    <>
      <Popover>
        <PopoverTrigger render={<Button />}>Edit</PopoverTrigger>
        <PopoverContent aria-label="Editor">
          <InputGroup>
            <InputGroupInput aria-label="Note" />
          </InputGroup>
          {onBrandChange && <Button onClick={onBrandChange}>Switch brand</Button>}
        </PopoverContent>
      </Popover>
      <InputGroup>
        <InputGroupInput aria-label="Name" />
      </InputGroup>
    </>
  )
}

export function DocumentApp() {
  return (
    <FluentDocumentProvider theme={webLightTheme}>
      <Editor />
    </FluentDocumentProvider>
  )
}

export function Sections() {
  const [theme, setTheme] = useState(teamsDarkTheme)
  return (
    <FluentSectionProvider theme={webLightTheme} dir="ltr">
      <span className="bg-primary" id="outer">Outer</span>
      <FluentSectionProvider theme={theme} dir="rtl">
        <Editor onBrandChange={() => setTheme({ ...theme, colorBrandBackground: "#006633" })} />
      </FluentSectionProvider>
    </FluentSectionProvider>
  )
}
