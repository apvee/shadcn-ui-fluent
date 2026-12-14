import { useId } from "react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function TableDensity({ onChange, card, onCardChange }: {
  onChange: (size: string) => void
  card: boolean
  onCardChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 in-[[data-skin=fluent]]:flex">
      <Tabs defaultValue="medium" onValueChange={(value) => onChange(String(value))}>
        <TabsList aria-label="Densità tabella">
          <TabsTrigger value="medium">Medium</TabsTrigger>
          <TabsTrigger value="small">Small</TabsTrigger>
          <TabsTrigger value="extra-small">Extra small</TabsTrigger>
        </TabsList>
      </Tabs>
      <Label htmlFor={id}>
        <Switch
          id={id}
          checked={card}
          onCheckedChange={onCardChange}
          className="rtl:data-checked:[&>[data-slot=switch-thumb]]:-translate-x-[calc(100%-2px)]"
        />
        Card
      </Label>
    </div>
  )
}
