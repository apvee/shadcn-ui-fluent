import { webDarkTheme, webLightTheme } from "@fluentui/react-components"
import { createRoot } from "react-dom/client"
import { FluentDocumentProvider } from "../../../theme/src/FluentDocumentProvider"
import { FluentSectionProvider } from "../../../theme/src/FluentSectionProvider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"

const custom = "bg-[#fef3c7] border-[#d97706] dark:bg-[#422006] dark:border-[#fbbf24] focus-visible:border-[#9333ea] focus-visible:ring-2 focus-visible:ring-[#c084fc] dark:focus-visible:border-[#a855f7]"
const dark = matchMedia("(prefers-color-scheme: dark)").matches
const section = document.body.dataset.provider === "Section"
const Provider = section ? FluentSectionProvider : FluentDocumentProvider

function OriginalCases() {
  return (
    <>
      <Card id="flat" className="shadow-none border-0 ring-0 rounded-lg">
        <Badge id="tag" className="rounded-full bg-teal-700">Attivo</Badge>
        <Input id="custom" className={custom + " h-10 rounded-full"} defaultValue="Colore personalizzato" />
        <InputGroup id="groupCustom" className={custom}>
          <InputGroupAddon>@</InputGroupAddon>
          <InputGroupInput defaultValue="mario" />
        </InputGroup>
        <Textarea id="area" className={custom + " resize-none"} defaultValue="Note" />
        <Button id="button" className="bg-red-500 hover:bg-red-600 focus-visible:ring-4 focus-visible:ring-amber-500">Salva</Button>
        <Button id="disable" disabled className="disabled:bg-indigo-200 disabled:text-indigo-950 disabled:opacity-100">Invia</Button>
      </Card>
      <Input id="red" className="bg-red-500 border-red-500 dark:bg-red-500" />
      <Input id="nofx" className="transition-none" />
      <Input id="responsive" className="h-10 bg-orange-300 dark:bg-indigo-200 sm:h-12 sm:rounded-full sm:bg-blue-200 sm:border-blue-500 dark:sm:bg-teal-800" />
      <Input id="image" className="bg-none bg-cyan-100 dark:bg-teal-900 focus-visible:ring-2 focus-visible:ring-green-400" />
      <Input id="invalid" aria-invalid="true" className="aria-invalid:border-orange-600 dark:aria-invalid:border-orange-400 aria-invalid:ring-amber-300 dark:aria-invalid:ring-orange-400" />
      <Input id="inline" style={{ backgroundColor: "#fffead", borderColor: "#b92a79" }} />
      <Input id="disabled" disabled className="disabled:bg-blue-200 disabled:opacity-100 dark:disabled:bg-blue-800" />
      <Card id="shadow" className="shadow-none">Solo shadow-none</Card>
      <Card id="strong" className="shadow-xl ring-0">Ombra XL</Card>
      <Table>
        <TableBody>
          <TableRow id="item" className="hover:bg-cyan-200">
            <TableCell id="cell" className="h-24 py-3">Riga</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <Popover>
        <PopoverTrigger render={<Button />}>Menu</PopoverTrigger>
        <PopoverContent id="panel" className="shadow-none ring-0 bg-teal-200">Azioni</PopoverContent>
      </Popover>
      <Dialog>
        <DialogTrigger render={<Button />}>Dialog</DialogTrigger>
        <DialogContent id="dialog" className="sm:max-w-3xl shadow-none ring-0">
          <DialogTitle>Titolo</DialogTitle>
          <DialogDescription>Contenuto</DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  )
}

function AdditionalCases() {
  return (
    <>
      <Button id="previous" variant="outline" disabled>Indietro</Button>
      <Input id="normal" />
      <Input id="sm" className="sm:bg-blue-200" />
      <Input id="darkSm" className="dark:sm:bg-green-800" />
      <Input id="disabledTransparent" disabled className="disabled:bg-transparent dark:disabled:bg-transparent" />
      <Input id="darkTransparent" className="dark:bg-transparent" />
      <Input id="inputColor" className="bg-input" />
      <Input id="bottom" className="border-b-emerald-500" />
      <Input id="noImage" className="bg-none" />
      <Input id="invalidNoImage" aria-invalid="true" className="bg-none" />
      <InputGroup id="group" className="bg-none transition-none">
        <InputGroupInput id="child" />
      </InputGroup>
      <Button id="primary">Salva</Button>
      <Button id="outlineSm" variant="outline" className="sm:bg-blue-200">Indietro</Button>
      <Button id="primarySm" className="sm:hover:bg-red-600 sm:focus-visible:ring-4">Salva</Button>
      <Button id="outlineDarkSm" variant="outline" className="dark:sm:bg-blue-200">Indietro</Button>
      <Button id="primaryDarkSm" className="dark:sm:hover:bg-red-600 dark:sm:focus-visible:ring-4">Salva</Button>
      <FluentSectionProvider theme={dark ? webLightTheme : webDarkTheme}>
        <Input id="nested" />
      </FluentSectionProvider>
    </>
  )
}

createRoot(document.getElementById("root")!).render(
  <>
    {section && (
      <>
        <div id="utility" className="border border-input bg-transparent transition-colors">Esterno</div>
        <Input id="external" />
      </>
    )}
    <Provider theme={dark ? webDarkTheme : webLightTheme}>
      <main style={{ display: "grid", gap: 12, padding: 18 }}>
        <OriginalCases />
        <AdditionalCases />
      </main>
    </Provider>
  </>
)
