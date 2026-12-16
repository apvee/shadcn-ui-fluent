import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldSeparator,
} from "@/components/ui/field"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Example, ExampleWrapper } from "@/demos/example"

export default function FieldSlotsExample() {
  return (
    <ExampleWrapper>
      <Example title="Plain and labeled separators">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="separator-name">Full name</FieldLabel>
            <Input id="separator-name" autoComplete="name" />
          </Field>
          <FieldSeparator />
          <Field>
            <FieldLabel htmlFor="separator-email">Email</FieldLabel>
            <Input id="separator-email" type="email" autoComplete="email" />
          </Field>
          <FieldSeparator>Optional</FieldSeparator>
          <Field>
            <FieldLabel htmlFor="separator-phone">Phone</FieldLabel>
            <Input id="separator-phone" type="tel" autoComplete="tel" />
          </Field>
        </FieldGroup>
      </Example>
      <Example title="Single error and error list">
        <FieldGroup>
          <Field data-invalid="true">
            <FieldLabel htmlFor="field-error-email">Email</FieldLabel>
            <Input id="field-error-email" type="email" defaultValue="alex" aria-invalid aria-describedby="field-email-message" />
            <FieldError id="field-email-message">Enter a complete email address.</FieldError>
          </Field>
          <Field data-invalid="true">
            <FieldLabel htmlFor="field-error-password">Password</FieldLabel>
            <Input id="field-error-password" type="password" defaultValue="short" aria-invalid aria-describedby="field-password-messages" />
            <FieldError
              id="field-password-messages"
              errors={[
                { message: "Use at least eight characters." },
                { message: "Include at least one number." },
              ]}
            />
          </Field>
        </FieldGroup>
      </Example>
      <Example title="Vertical and legend">
        <NotificationField orientation="vertical" />
      </Example>
      <Example title="Responsive">
        <NotificationField orientation="responsive" />
      </Example>
    </ExampleWrapper>
  )
}

function NotificationField({ orientation }: { orientation: "vertical" | "responsive" }) {
  return (
    <FieldSet className="w-full">
      <FieldLegend variant={orientation === "vertical" ? "legend" : "label"}>Notifications</FieldLegend>
      <FieldGroup>
        <Field orientation={orientation}>
          <Checkbox id={`field-${orientation}`} />
          <FieldLabel htmlFor={`field-${orientation}`}>Weekly summary</FieldLabel>
        </Field>
      </FieldGroup>
    </FieldSet>
  )
}
