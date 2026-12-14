import { useState } from "react"

import { Calendar } from "@/components/ui/calendar"
import { Example, ExampleWrapper } from "@/demos/example"

export default function CalendarTimeZoneExample() {
  const [date, setDate] = useState<Date>()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone })

  return (
    <ExampleWrapper>
      <Example title="Selected Date with Time Zone">
        <Calendar
          className="rounded-lg border"
          mode="single"
          selected={date}
          onSelect={setDate}
          timeZone={timeZone}
        />
        <p className="text-sm text-muted-foreground" role="status">
          {date ? formatter.format(date) : "Select a date"} ({timeZone})
        </p>
      </Example>
    </ExampleWrapper>
  )
}
