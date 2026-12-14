// Imported from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (apps/v4/examples/base/input-inline.tsx).
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function InputInline() {
  return (
    <Field orientation="horizontal">
      <Input type="search" placeholder="Search..." />
      <Button>Search</Button>
    </Field>
  )
}

export default InputInline
