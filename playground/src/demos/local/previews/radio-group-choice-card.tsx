// Adapted from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (apps/v4/examples/base/radio-group-choice-card.tsx). MIT, see LICENSE.shadcn.md.
import { useId } from "react"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

export function RadioGroupChoiceCard() {
  const prefix = useId()
  return (
    <RadioGroup defaultValue="plus" className="max-w-sm">
      <FieldLabel htmlFor={`${prefix}-radio-group-choice-card-plus-plan`}>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldTitle>Plus</FieldTitle>
            <FieldDescription>
              For individuals and small teams.
            </FieldDescription>
          </FieldContent>
          <RadioGroupItem value="plus" id={`${prefix}-radio-group-choice-card-plus-plan`} />
        </Field>
      </FieldLabel>
      <FieldLabel htmlFor={`${prefix}-radio-group-choice-card-pro-plan`}>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldTitle>Pro</FieldTitle>
            <FieldDescription>For growing businesses.</FieldDescription>
          </FieldContent>
          <RadioGroupItem value="pro" id={`${prefix}-radio-group-choice-card-pro-plan`} />
        </Field>
      </FieldLabel>
      <FieldLabel htmlFor={`${prefix}-radio-group-choice-card-enterprise-plan`}>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldTitle>Enterprise</FieldTitle>
            <FieldDescription>
              For large teams and enterprises.
            </FieldDescription>
          </FieldContent>
          <RadioGroupItem value="enterprise" id={`${prefix}-radio-group-choice-card-enterprise-plan`} />
        </Field>
      </FieldLabel>
    </RadioGroup>
  )
}

export default RadioGroupChoiceCard
