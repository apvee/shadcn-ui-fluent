import { Field as BaseField } from "@base-ui/react/field"
import { Form } from "@base-ui/react/form"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Example, ExampleWrapper } from "@/demos/example"

export default function FormValidationExample() {
  const prefix = useId()
  const [errors, setErrors] = useState<Form.Props["errors"]>()
  const [submitted, setSubmitted] = useState(false)
  const [version, setVersion] = useState(0)

  function reset() {
    setErrors(undefined)
    setSubmitted(false)
    setVersion((previous) => previous + 1)
  }

  return (
    <ExampleWrapper>
      <Example title="Inline validation, returned errors and reset">
        <div className="grid gap-4">
          <Form<{ email: string }>
            id={`${prefix}-demo-invite-form`}
            key={version}
            errors={errors}
            onReset={reset}
            onChange={() => setSubmitted(false)}
            onFormSubmit={({ email }) => {
              const isTaken = email.toLowerCase() === "taken@example.com"
              setErrors(isTaken ? { email: "An invitation has already been sent to this address." } : undefined)
              setSubmitted(!isTaken)
            }}
          >
            <FieldGroup>
              <BaseField.Root name="email" render={<Field />}>
                <BaseField.Label render={<FieldLabel />}>Email address</BaseField.Label>
                <Input type="email" required autoComplete="email" />
                <BaseField.Description render={<FieldDescription />}>
                  Try taken@example.com to see a simulated submission error.
                </BaseField.Description>
                <BaseField.Error render={<FieldError />} />
              </BaseField.Root>
              <BaseField.Root name="updates" render={<Field orientation="horizontal" />}>
                <Checkbox id={`${prefix}-demo-invite-updates`} />
                <FieldLabel htmlFor={`${prefix}-demo-invite-updates`}>Send me a copy</FieldLabel>
              </BaseField.Root>
            </FieldGroup>
          </Form>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" form={`${prefix}-demo-invite-form`}>Send invitation</Button>
            <Button type="reset" form={`${prefix}-demo-invite-form`} variant="outline">Reset</Button>
          </div>
          {submitted && <p role="status">Invitation sent.</p>}
        </div>
      </Example>
    </ExampleWrapper>
  )
}
