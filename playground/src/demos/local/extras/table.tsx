import { useState } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Example, ExampleWrapper } from "@/demos/example"
import { TableDensity } from "@/demos/TableDensity"

const reports = ["Monthly summary", "Open invoices", "Budget forecast"]

export default function TableSelection() {
  const [size, setSize] = useState("medium")
  const [card, setCard] = useState(false)
  const [selected, setSelected] = useState<string[]>([reports[0]])

  return (
    <ExampleWrapper className="min-h-0">
      <div className="col-span-full in-[[data-skin=nova]]:hidden">
        <TableDensity onChange={setSize} card={card} onCardChange={setCard} />
      </div>
      <Example title="Selected rows">
        <Table data-size={size} data-appearance={card ? "card" : undefined}>
          <TableHeader>
            <TableRow>
              <TableHead><span className="sr-only">Selection</span></TableHead>
              <TableHead>Report</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => (
              <TableRow key={report} data-state={selected.includes(report) ? "selected" : undefined}>
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${report}`}
                    checked={selected.includes(report)}
                    onCheckedChange={(checked) => setSelected((previous) =>
                      checked ? [...previous, report] : previous.filter((entry) => entry !== report)
                    )}
                  />
                </TableCell>
                <TableCell>{report}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Example>
      <Example fluent title="Text only" containerClassName="in-[[data-skin=nova]]:hidden">
        <Table data-size={size} data-appearance={card ? "card" : undefined}>
          <TableHeader>
            <TableRow><TableHead>Report</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => (
              <TableRow key={report}>
                <TableCell>{report}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Example>
    </ExampleWrapper>
  )
}
