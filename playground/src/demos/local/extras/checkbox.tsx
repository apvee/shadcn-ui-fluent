import { useId, useState } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel, FieldGroup } from "@/components/ui/field"
import { Example, ExampleWrapper } from "@/demos/example"

export default function CheckboxStatesExample() {
  const [email, setEmail] = useState(true)
  const [sms, setSms] = useState(false)
  const id = useId()

  return (
    <ExampleWrapper>
      <Example title="Mixed and Disabled Checked">
        <FieldGroup>
          <Field orientation="horizontal">
            <Checkbox
              id={`${id}-all`}
              checked={email && sms}
              indeterminate={email !== sms}
              onCheckedChange={(checked) => {
                setEmail(checked)
                setSms(checked)
              }}
            />
            <FieldLabel htmlFor={`${id}-all`}>All notification channels</FieldLabel>
          </Field>
          <Field orientation="horizontal" className="ps-6">
            <Checkbox id={`${id}-email`} checked={email} onCheckedChange={setEmail} />
            <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
          </Field>
          <Field orientation="horizontal" className="ps-6">
            <Checkbox id={`${id}-sms`} checked={sms} onCheckedChange={setSms} />
            <FieldLabel htmlFor={`${id}-sms`}>SMS</FieldLabel>
          </Field>
          <Field orientation="horizontal" data-disabled>
            <Checkbox id={`${id}-required`} defaultChecked disabled />
            <FieldLabel htmlFor={`${id}-required`}>Required security alerts</FieldLabel>
          </Field>
        </FieldGroup>
      </Example>
    </ExampleWrapper>
  )
}
