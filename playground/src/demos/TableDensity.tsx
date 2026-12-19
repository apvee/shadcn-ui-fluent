import { useId } from "react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function tableClassName(size: string, card: boolean): string {
  const density = size === "small"
    ? "[&>tbody>tr>td]:h-[34px] [&>tbody>tr>td]:py-1"
    : size === "extra-small" ? "[&>tbody>tr>td]:h-6 [&>tbody>tr>td]:py-0" : ""
  return [card && "border bg-card", density].filter(Boolean).join(" ")
}

export function paymentClassName(status: string) {
  const treatment = status === "success"
    ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
    : status === "failed" ? "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200" : ""
  return treatment ? `inline-block rounded-sm capitalize px-1 ${treatment}` : "capitalize"
}

export function TableDensity({ onChange, card, onCardChange }: {
  onChange: (size: string) => void
  card: boolean
  onCardChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 in-[.fluent]:flex">
      <Tabs defaultValue="medium" onValueChange={(value) => onChange(String(value))}>
        <TabsList aria-label="Table density">
          <TabsTrigger value="medium">Medium</TabsTrigger>
          <TabsTrigger value="small">Small</TabsTrigger>
          <TabsTrigger value="extra-small">Extra small</TabsTrigger>
        </TabsList>
      </Tabs>
      <Label htmlFor={id}>
        <Switch id={id} checked={card} onCheckedChange={onCardChange} />
        Card
      </Label>
    </div>
  )
}
