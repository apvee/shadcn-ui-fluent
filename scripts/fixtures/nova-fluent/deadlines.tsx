import { useState } from "react"
import { it } from "react-day-picker/locale"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Table, TableRow, TableBody, TableHead, TableHeader, TableCell } from "@/components/ui/table"

// Keep the prototype's override examples in the Tailwind scan for the size comparison.
// h-10 rounded-full bg-red-500 border-red-500 shadow-none border-0 hover:bg-red-600

const row = { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } as const

function Actions() {
  return (
    <div style={row}>
      <Select defaultValue="Tutti">
        <SelectTrigger aria-label="Filtro"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="Tutti">Tutti</SelectItem>
          <SelectItem value="Aperti">Aperti</SelectItem>
        </SelectContent>
      </Select>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Azioni</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Modifica</DropdownMenuItem>
          <DropdownMenuItem>Duplica</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Elimina</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export function Deadlines() {
  const [selected, change] = useState<Date | undefined>(new Date(2026, 11, 15))
  return (
    <main style={{ padding: 16, background: "var(--secondary)", minHeight: "100vh" }}>
      <Card>
        <CardContent>
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ ...row, justifyContent: "space-between" }}>
              <strong style={{ fontSize: 17 }}>Scadenze</strong>
              <Button>Salva</Button>
            </div>
            <div style={{ justifySelf: "center" }}>
              <Calendar mode="single" today={new Date(2026, 11, 9)} defaultMonth={new Date(2026, 11, 1)}
                selected={selected} onSelect={change} locale={it} />
            </div>
            <Actions />
            <Table>
              <TableHeader>
                <TableRow><TableHead>Attività</TableHead><TableHead>Stato</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                <TableRow data-state="selected"><TableCell>Analisi</TableCell><TableCell>Completata</TableCell></TableRow>
                <TableRow><TableCell>Revisione</TableCell><TableCell>In corso</TableCell></TableRow>
                <TableRow><TableCell>Consegna</TableCell><TableCell>Da avviare</TableCell></TableRow>
              </TableBody>
            </Table>
            <Progress value={65} aria-label="Avanzamento" />
            <Alert variant="destructive"><AlertTitle>Una scadenza è superata</AlertTitle></Alert>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
