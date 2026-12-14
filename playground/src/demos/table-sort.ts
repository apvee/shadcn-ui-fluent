import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"

const states = {
  none: { ariaSort: "none", Icon: ArrowUpDown },
  asc: { ariaSort: "ascending", Icon: ArrowUp },
  desc: { ariaSort: "descending", Icon: ArrowDown },
} as const

export function tableSort(direction: false | "asc" | "desc") {
  return states[direction || "none"]
}
