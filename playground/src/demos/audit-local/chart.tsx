import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Example, ExampleWrapper } from "@/demos/example"

const data = [
  { month: "Jan", desktop: 120, mobile: 80 },
  { month: "Feb", desktop: 165, mobile: 94 },
  { month: "Mar", desktop: 143, mobile: 103 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
} satisfies ChartConfig

const examples = [
  { title: "Tooltip without a label", hideLabel: true },
  { title: "Tooltip without an indicator", hideIndicator: true },
]

export default function ChartOptions() {
  return (
    <ExampleWrapper className="min-h-0">
      {examples.map(({ title, ...options }) => (
        <Example title={title} key={title}>
          <ChartContainer config={config} className="w-full">
            <BarChart accessibilityLayer data={data}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <ChartTooltip defaultIndex={1} content={<ChartTooltipContent {...options} />} />
              <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
              <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
            </BarChart>
          </ChartContainer>
        </Example>
      ))}
    </ExampleWrapper>
  )
}
