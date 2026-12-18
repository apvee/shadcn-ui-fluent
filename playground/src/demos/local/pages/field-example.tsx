// Adapted from shadcn/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 (base-nova/field-example.tsx). MIT, see LICENSE.shadcn.md.
"use client"

import { useId, useState } from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"

import {
  Example,
  ExampleWrapper,
} from "@/demos/example"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

export default function FieldExample() {
  return (
    <ExampleWrapper>
      <InputFields />
      <TextareaFields />
      <SelectFields />
      <CheckboxFields />
      <RadioFields />
      <SwitchFields />
      <SliderFields />
      <NativeSelectFields />
      <InputOTPFields />
      <HorizontalFields />
    </ExampleWrapper>
  )
}

function InputFields() {
  const prefix = useId()
  return (
    <Example title="Input Fields">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${prefix}-input-basic`}>Basic Input</FieldLabel>
          <Input id={`${prefix}-input-basic`} placeholder="Enter text" />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-input-with-desc`}>
            Input with Description
          </FieldLabel>
          <Input id={`${prefix}-input-with-desc`} placeholder="Enter your username" />
          <FieldDescription>
            Choose a unique username for your account.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-input-desc-first`}>Email Address</FieldLabel>
          <FieldDescription>
            We&apos;ll never share your email with anyone.
          </FieldDescription>
          <Input
            id={`${prefix}-input-desc-first`}
            type="email"
            placeholder="email@example.com"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-input-required`}>
            Required Field <span className="text-destructive">*</span>
          </FieldLabel>
          <Input
            id={`${prefix}-input-required`}
            placeholder="This field is required"
            required
          />
          <FieldDescription>This field must be filled out.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-input-disabled`}>Disabled Input</FieldLabel>
          <Input id={`${prefix}-input-disabled`} placeholder="Cannot edit" disabled />
          <FieldDescription>This field is currently disabled.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-input-badge`}>
            Input with Badge{" "}
            <Badge variant="secondary" className="ml-auto">
              Recommended
            </Badge>
          </FieldLabel>
          <Input id={`${prefix}-input-badge`} placeholder="Enter value" />
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor={`${prefix}-input-invalid`}>Invalid Input</FieldLabel>
          <Input
            id={`${prefix}-input-invalid`} aria-describedby={`${prefix}-input-invalid-error`}
            placeholder="This field has an error"
            aria-invalid
          />
          <FieldError id={`${prefix}-input-invalid-error`}>This field contains validation errors.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel htmlFor={`${prefix}-input-disabled-field`}>Disabled Field</FieldLabel>
          <Input id={`${prefix}-input-disabled-field`} placeholder="Cannot edit" disabled />
          <FieldDescription>This field is currently disabled.</FieldDescription>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function TextareaFields() {
  const prefix = useId()
  return (
    <Example title="Textarea Fields">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${prefix}-textarea-basic`}>Basic Textarea</FieldLabel>
          <Textarea id={`${prefix}-textarea-basic`} placeholder="Enter your message" />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-textarea-comments`}>Comments</FieldLabel>
          <Textarea
            id={`${prefix}-textarea-comments`}
            placeholder="Share your thoughts..."
            className="min-h-[100px]"
          />
          <FieldDescription>Maximum 500 characters allowed.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-textarea-bio`}>Bio</FieldLabel>
          <FieldDescription>
            Tell us about yourself in a few sentences.
          </FieldDescription>
          <Textarea
            id={`${prefix}-textarea-bio`}
            placeholder="I am a..."
            className="min-h-[120px]"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-textarea-desc-after`}>Message</FieldLabel>
          <Textarea id={`${prefix}-textarea-desc-after`} placeholder="Enter your message" />
          <FieldDescription>
            Enter your message so it is long enough to test the layout.
          </FieldDescription>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor={`${prefix}-textarea-invalid`}>Invalid Textarea</FieldLabel>
          <Textarea
            id={`${prefix}-textarea-invalid`} aria-describedby={`${prefix}-textarea-invalid-error`}
            placeholder="This field has an error"
            aria-invalid
          />
          <FieldError id={`${prefix}-textarea-invalid-error`}>This field contains validation errors.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel htmlFor={`${prefix}-textarea-disabled-field`}>
            Disabled Field
          </FieldLabel>
          <Textarea
            id={`${prefix}-textarea-disabled-field`}
            placeholder="Cannot edit"
            disabled
          />
          <FieldDescription>This field is currently disabled.</FieldDescription>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function SelectFields() {
  const prefix = useId()
  const basicItems = [
    { label: "Choose an option", value: null },
    { label: "Option 1", value: "option1" },
    { label: "Option 2", value: "option2" },
    { label: "Option 3", value: "option3" },
  ]
  const countryItems = [
    { label: "Select your country", value: null },
    { label: "United States", value: "us" },
    { label: "United Kingdom", value: "uk" },
    { label: "Canada", value: "ca" },
  ]
  const timezoneItems = [
    { label: "Select timezone", value: null },
    { label: "UTC", value: "utc" },
    { label: "Eastern Time", value: "est" },
    { label: "Pacific Time", value: "pst" },
  ]
  const invalidItems = [
    { label: "This field has an error", value: null },
    { label: "Option 1", value: "option1" },
    { label: "Option 2", value: "option2" },
    { label: "Option 3", value: "option3" },
  ]
  const disabledItems = [
    { label: "Cannot select", value: null },
    { label: "Option 1", value: "option1" },
    { label: "Option 2", value: "option2" },
    { label: "Option 3", value: "option3" },
  ]

  return (
    <Example title="Select Fields">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${prefix}-select-basic`}>Basic Select</FieldLabel>
          <Select items={basicItems}>
            <SelectTrigger id={`${prefix}-select-basic`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {basicItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-select-country`}>Country</FieldLabel>
          <Select items={countryItems}>
            <SelectTrigger id={`${prefix}-select-country`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {countryItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Select the country where you currently reside.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-select-timezone`}>Timezone</FieldLabel>
          <FieldDescription>
            Choose your local timezone for accurate scheduling.
          </FieldDescription>
          <Select items={timezoneItems}>
            <SelectTrigger id={`${prefix}-select-timezone`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {timezoneItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor={`${prefix}-select-invalid`}>Invalid Select</FieldLabel>
          <Select items={invalidItems}>
            <SelectTrigger id={`${prefix}-select-invalid`} aria-describedby={`${prefix}-select-invalid-error`} aria-invalid>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {invalidItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldError id={`${prefix}-select-invalid-error`}>This field contains validation errors.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel htmlFor={`${prefix}-select-disabled-field`}>
            Disabled Field
          </FieldLabel>
          <Select items={disabledItems} disabled>
            <SelectTrigger id={`${prefix}-select-disabled-field`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {disabledItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>This field is currently disabled.</FieldDescription>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function NativeSelectFields() {
  const prefix = useId()
  return (
    <Example title="Native Select Fields">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${prefix}-native-select-basic`}>
            Basic Native Select
          </FieldLabel>
          <NativeSelect id={`${prefix}-native-select-basic`}>
            <NativeSelectOption value="">Choose an option</NativeSelectOption>
            <NativeSelectOption value="option1">Option 1</NativeSelectOption>
            <NativeSelectOption value="option2">Option 2</NativeSelectOption>
            <NativeSelectOption value="option3">Option 3</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-native-select-country`}>Country</FieldLabel>
          <NativeSelect id={`${prefix}-native-select-country`}>
            <NativeSelectOption value="">
              Select your country
            </NativeSelectOption>
            <NativeSelectOption value="us">United States</NativeSelectOption>
            <NativeSelectOption value="uk">United Kingdom</NativeSelectOption>
            <NativeSelectOption value="ca">Canada</NativeSelectOption>
          </NativeSelect>
          <FieldDescription>
            Select the country where you currently reside.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-native-select-timezone`}>Timezone</FieldLabel>
          <FieldDescription>
            Choose your local timezone for accurate scheduling.
          </FieldDescription>
          <NativeSelect id={`${prefix}-native-select-timezone`}>
            <NativeSelectOption value="">Select timezone</NativeSelectOption>
            <NativeSelectOption value="utc">UTC</NativeSelectOption>
            <NativeSelectOption value="est">Eastern Time</NativeSelectOption>
            <NativeSelectOption value="pst">Pacific Time</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-native-select-grouped`}>
            Grouped Options
          </FieldLabel>
          <NativeSelect id={`${prefix}-native-select-grouped`}>
            <NativeSelectOption value="">Select a region</NativeSelectOption>
            <NativeSelectOptGroup label="North America">
              <NativeSelectOption value="us">United States</NativeSelectOption>
              <NativeSelectOption value="ca">Canada</NativeSelectOption>
              <NativeSelectOption value="mx">Mexico</NativeSelectOption>
            </NativeSelectOptGroup>
            <NativeSelectOptGroup label="Europe">
              <NativeSelectOption value="uk">United Kingdom</NativeSelectOption>
              <NativeSelectOption value="fr">France</NativeSelectOption>
              <NativeSelectOption value="de">Germany</NativeSelectOption>
            </NativeSelectOptGroup>
          </NativeSelect>
          <FieldDescription>
            Native select with grouped options using optgroup.
          </FieldDescription>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor={`${prefix}-native-select-invalid`}>
            Invalid Native Select
          </FieldLabel>
          <NativeSelect id={`${prefix}-native-select-invalid`} aria-describedby={`${prefix}-native-select-invalid-error`} aria-invalid>
            <NativeSelectOption value="">
              This field has an error
            </NativeSelectOption>
            <NativeSelectOption value="option1">Option 1</NativeSelectOption>
            <NativeSelectOption value="option2">Option 2</NativeSelectOption>
            <NativeSelectOption value="option3">Option 3</NativeSelectOption>
          </NativeSelect>
          <FieldError id={`${prefix}-native-select-invalid-error`}>This field contains validation errors.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel htmlFor={`${prefix}-native-select-disabled-field`}>
            Disabled Field
          </FieldLabel>
          <NativeSelect id={`${prefix}-native-select-disabled-field`} disabled>
            <NativeSelectOption value="">Cannot select</NativeSelectOption>
            <NativeSelectOption value="option1">Option 1</NativeSelectOption>
            <NativeSelectOption value="option2">Option 2</NativeSelectOption>
            <NativeSelectOption value="option3">Option 3</NativeSelectOption>
          </NativeSelect>
          <FieldDescription>This field is currently disabled.</FieldDescription>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function CheckboxFields() {
  const prefix = useId()
  return (
    <Example title="Checkbox Fields">
      <FieldGroup>
        <Field orientation="horizontal">
          <Checkbox id={`${prefix}-checkbox-basic`} defaultChecked />
          <FieldLabel htmlFor={`${prefix}-checkbox-basic`}>
            I agree to the terms and conditions
          </FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor={`${prefix}-checkbox-right`}>
            Accept terms and conditions
          </FieldLabel>
          <Checkbox id={`${prefix}-checkbox-right`} />
        </Field>
        <Field orientation="horizontal">
          <Checkbox id={`${prefix}-checkbox-with-desc`} />
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-checkbox-with-desc`}>
              Subscribe to newsletter
            </FieldLabel>
            <FieldDescription>
              Receive weekly updates about new features and promotions.
            </FieldDescription>
          </FieldContent>
        </Field>
        <FieldLabel htmlFor={`${prefix}-checkbox-with-title`}>
          <Field orientation="horizontal">
            <Checkbox id={`${prefix}-checkbox-with-title`} />
            <FieldContent>
              <FieldTitle>Enable Touch ID</FieldTitle>
              <FieldDescription>
                Enable Touch ID to quickly unlock your device.
              </FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
        <FieldSet>
          <FieldLegend variant="label">Preferences</FieldLegend>
          <FieldDescription>
            Select all that apply to customize your experience.
          </FieldDescription>
          <FieldGroup className="gap-3">
            <Field orientation="horizontal">
              <Checkbox id={`${prefix}-pref-dark`} />
              <FieldLabel htmlFor={`${prefix}-pref-dark`}>Dark mode</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id={`${prefix}-pref-compact`} />
              <FieldLabel htmlFor={`${prefix}-pref-compact`}>Compact view</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id={`${prefix}-pref-notifications`} />
              <FieldLabel htmlFor={`${prefix}-pref-notifications`}>
                Enable notifications
              </FieldLabel>
            </Field>
          </FieldGroup>
        </FieldSet>
        <Field data-invalid orientation="horizontal">
          <Checkbox id={`${prefix}-checkbox-invalid`} aria-invalid />
          <FieldLabel htmlFor={`${prefix}-checkbox-invalid`}>Invalid checkbox</FieldLabel>
        </Field>
        <Field data-disabled orientation="horizontal">
          <Checkbox id={`${prefix}-checkbox-disabled-field`} disabled />
          <FieldLabel htmlFor={`${prefix}-checkbox-disabled-field`}>
            Disabled checkbox
          </FieldLabel>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function RadioFields() {
  const prefix = useId()
  return (
    <Example title="Radio Fields">
      <FieldGroup>
        <FieldSet>
          <FieldLegend variant="label">Subscription Plan</FieldLegend>
          <RadioGroup defaultValue="free">
            <Field orientation="horizontal">
              <RadioGroupItem value="free" id={`${prefix}-radio-free`} />
              <FieldLabel htmlFor={`${prefix}-radio-free`}>Free Plan</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <RadioGroupItem value="pro" id={`${prefix}-radio-pro`} />
              <FieldLabel htmlFor={`${prefix}-radio-pro`}>Pro Plan</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <RadioGroupItem value="enterprise" id={`${prefix}-radio-enterprise`} />
              <FieldLabel htmlFor={`${prefix}-radio-enterprise`}>Enterprise</FieldLabel>
            </Field>
          </RadioGroup>
        </FieldSet>
        <FieldSet>
          <FieldLegend variant="label">Battery Level</FieldLegend>
          <FieldDescription>
            Choose your preferred battery level.
          </FieldDescription>
          <RadioGroup>
            <Field orientation="horizontal">
              <RadioGroupItem value="high" id={`${prefix}-battery-high`} />
              <FieldLabel htmlFor={`${prefix}-battery-high`}>High</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <RadioGroupItem value="medium" id={`${prefix}-battery-medium`} />
              <FieldLabel htmlFor={`${prefix}-battery-medium`}>Medium</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <RadioGroupItem value="low" id={`${prefix}-battery-low`} />
              <FieldLabel htmlFor={`${prefix}-battery-low`}>Low</FieldLabel>
            </Field>
          </RadioGroup>
        </FieldSet>
        <RadioGroup className="gap-6">
          <Field orientation="horizontal">
            <RadioGroupItem value="option1" id={`${prefix}-radio-content-1`} />
            <FieldContent>
              <FieldLabel htmlFor={`${prefix}-radio-content-1`}>Enable Touch ID</FieldLabel>
              <FieldDescription>
                Enable Touch ID to quickly unlock your device.
              </FieldDescription>
            </FieldContent>
          </Field>
        </RadioGroup>
        <RadioGroup className="gap-3">
          <FieldLabel htmlFor={`${prefix}-radio-title-1`}>
            <Field orientation="horizontal">
              <RadioGroupItem value="title1" id={`${prefix}-radio-title-1`} />
              <FieldContent>
                <FieldTitle>Enable Touch ID</FieldTitle>
                <FieldDescription>
                  Enable Touch ID to quickly unlock your device.
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        </RadioGroup>
        <FieldSet>
          <FieldLegend variant="label">Invalid Radio Group</FieldLegend>
          <RadioGroup>
            <Field data-invalid orientation="horizontal">
              <RadioGroupItem
                value="invalid1"
                id={`${prefix}-radio-invalid-1`}
                aria-invalid
              />
              <FieldLabel htmlFor={`${prefix}-radio-invalid-1`}>
                Invalid Option 1
              </FieldLabel>
            </Field>
            <Field data-invalid orientation="horizontal">
              <RadioGroupItem
                value="invalid2"
                id={`${prefix}-radio-invalid-2`}
                aria-invalid
              />
              <FieldLabel htmlFor={`${prefix}-radio-invalid-2`}>
                Invalid Option 2
              </FieldLabel>
            </Field>
          </RadioGroup>
        </FieldSet>
        <FieldSet>
          <FieldLegend variant="label">Disabled Radio Group</FieldLegend>
          <RadioGroup disabled>
            <Field data-disabled orientation="horizontal">
              <RadioGroupItem
                value="disabled1"
                id={`${prefix}-radio-disabled-1`}
                disabled
              />
              <FieldLabel htmlFor={`${prefix}-radio-disabled-1`}>
                Disabled Option 1
              </FieldLabel>
            </Field>
            <Field data-disabled orientation="horizontal">
              <RadioGroupItem
                value="disabled2"
                id={`${prefix}-radio-disabled-2`}
                disabled
              />
              <FieldLabel htmlFor={`${prefix}-radio-disabled-2`}>
                Disabled Option 2
              </FieldLabel>
            </Field>
          </RadioGroup>
        </FieldSet>
      </FieldGroup>
    </Example>
  )
}

function SwitchFields() {
  const prefix = useId()
  return (
    <Example title="Switch Fields">
      <FieldGroup>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-switch-airplane`}>Airplane Mode</FieldLabel>
            <FieldDescription>
              Turn on airplane mode to disable all connections.
            </FieldDescription>
          </FieldContent>
          <Switch id={`${prefix}-switch-airplane`} />
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor={`${prefix}-switch-dark`}>Dark Mode</FieldLabel>
          <Switch id={`${prefix}-switch-dark`} />
        </Field>
        <Field orientation="horizontal">
          <Switch id={`${prefix}-switch-marketing`} />
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-switch-marketing`}>Marketing Emails</FieldLabel>
            <FieldDescription>
              Receive emails about new products, features, and more.
            </FieldDescription>
          </FieldContent>
        </Field>
        <Field>
          <FieldLabel>Privacy Settings</FieldLabel>
          <FieldDescription>Manage your privacy preferences.</FieldDescription>
          <Field orientation="horizontal">
            <Switch id={`${prefix}-switch-profile`} defaultChecked />
            <FieldLabel htmlFor={`${prefix}-switch-profile`}>
              Make profile visible to others
            </FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <Switch id={`${prefix}-switch-email`} />
            <FieldLabel htmlFor={`${prefix}-switch-email`}>
              Show email on profile
            </FieldLabel>
          </Field>
        </Field>
        <Field data-invalid orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-switch-invalid`}>Invalid Switch</FieldLabel>
            <FieldError id={`${prefix}-switch-invalid-error`}>This switch has validation errors.</FieldError>
          </FieldContent>
          <Switch id={`${prefix}-switch-invalid`} aria-describedby={`${prefix}-switch-invalid-error`} aria-invalid />
        </Field>
        <Field data-disabled orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-switch-disabled-field`}>
              Disabled Switch
            </FieldLabel>
            <FieldDescription>
              This switch is currently disabled.
            </FieldDescription>
          </FieldContent>
          <Switch id={`${prefix}-switch-disabled-field`} disabled />
        </Field>
      </FieldGroup>
    </Example>
  )
}

function SliderFields() {
  const prefix = useId()
  const [volume, setVolume] = useState([50])
  const [brightness, setBrightness] = useState([75])
  const [temperature, setTemperature] = useState([0.3, 0.7])
  const [priceRange, setPriceRange] = useState([25, 75])
  const [colorBalance, setColorBalance] = useState([10, 20, 70])

  return (
    <Example title="Slider Fields">
      <FieldGroup>
        <Field>
          <FieldLabel id={`${prefix}-slider-volume-label`}>Volume</FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-volume-label`}
            value={volume}
            onValueChange={(value) => setVolume(value as number[])}
            max={100}
            step={1}
          />
        </Field>
        <Field>
          <FieldLabel id={`${prefix}-slider-brightness-label`}>Screen Brightness</FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-brightness-label`}
            value={brightness}
            onValueChange={(value) => setBrightness(value as number[])}
            max={100}
            step={5}
          />
          <FieldDescription>
            Current brightness: {brightness[0]}%
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel id={`${prefix}-slider-quality-label`}>Video Quality</FieldLabel>
          <FieldDescription>
            Higher quality uses more bandwidth.
          </FieldDescription>
          <Slider
            aria-labelledby={`${prefix}-slider-quality-label`}
            defaultValue={[720]}
            max={1080}
            min={360}
            step={360}
          />
        </Field>
        <Field>
          <FieldLabel id={`${prefix}-slider-temperature-label`}>
            Temperature Range
          </FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-temperature-label`}
            value={temperature}
            onValueChange={(value) => setTemperature(value as number[])}
            min={0}
            max={1}
            step={0.1}
          />
          <FieldDescription>
            Range: {temperature[0].toFixed(1)} - {temperature[1].toFixed(1)}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel id={`${prefix}-slider-price-range-label`}>Price Range</FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-price-range-label`}
            value={priceRange}
            onValueChange={(value) => setPriceRange(value as number[])}
            max={100}
            step={5}
          />
          <FieldDescription>
            ${priceRange[0]} - ${priceRange[1]}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel id={`${prefix}-slider-color-balance-label`}>Color Balance</FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-color-balance-label`}
            value={colorBalance}
            onValueChange={(value) => setColorBalance(value as number[])}
            max={100}
            step={10}
          />
          <FieldDescription>
            Red: {colorBalance[0]}%, Green: {colorBalance[1]}%, Blue:{" "}
            {colorBalance[2]}%
          </FieldDescription>
        </Field>
        <Field data-invalid>
          <FieldLabel id={`${prefix}-slider-invalid-label`}>Invalid Slider</FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-invalid-label`} aria-describedby={`${prefix}-slider-invalid-error`}
            defaultValue={[30]}
            max={100}
            aria-invalid
          />
          <FieldError id={`${prefix}-slider-invalid-error`}>This slider has validation errors.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel id={`${prefix}-slider-disabled-field-label`}>
            Disabled Slider
          </FieldLabel>
          <Slider
            aria-labelledby={`${prefix}-slider-disabled-field-label`}
            defaultValue={[50]}
            max={100}
            disabled
          />
          <FieldDescription>
            This slider is currently disabled.
          </FieldDescription>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function InputOTPFields() {
  const prefix = useId()
  const [value, setValue] = useState("")
  const [pinValue, setPinValue] = useState("")

  return (
    <Example title="OTP Input Fields">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${prefix}-otp-basic`}>Verification Code</FieldLabel>
          <InputOTP id={`${prefix}-otp-basic`} maxLength={6}>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-otp-with-desc`}>Enter OTP</FieldLabel>
          <InputOTP
            id={`${prefix}-otp-with-desc`}
            maxLength={6}
            value={value}
            onChange={setValue}
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>
            Enter the 6-digit code sent to your email.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-otp-separator`}>
            Two-Factor Authentication
          </FieldLabel>
          <InputOTP id={`${prefix}-otp-separator`} maxLength={6}>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>
            Enter the code from your authenticator app.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${prefix}-otp-pin`}>PIN Code</FieldLabel>
          <InputOTP
            id={`${prefix}-otp-pin`}
            maxLength={4}
            pattern={REGEXP_ONLY_DIGITS}
            value={pinValue}
            onChange={setPinValue}
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>
            Enter your 4-digit PIN (numbers only).
          </FieldDescription>
        </Field>
        <Field data-invalid>
          <FieldLabel htmlFor={`${prefix}-otp-invalid`}>Invalid OTP</FieldLabel>
          <InputOTP id={`${prefix}-otp-invalid`} aria-describedby={`${prefix}-otp-invalid-error`} aria-invalid maxLength={6}>
            <InputOTPGroup>
              <InputOTPSlot index={0} aria-invalid />
              <InputOTPSlot index={1} aria-invalid />
              <InputOTPSlot index={2} aria-invalid />
              <InputOTPSlot index={3} aria-invalid />
              <InputOTPSlot index={4} aria-invalid />
              <InputOTPSlot index={5} aria-invalid />
            </InputOTPGroup>
          </InputOTP>
          <FieldError id={`${prefix}-otp-invalid-error`}>This OTP field contains validation errors.</FieldError>
        </Field>
        <Field data-disabled>
          <FieldLabel htmlFor={`${prefix}-otp-disabled-field`}>Disabled OTP</FieldLabel>
          <InputOTP id={`${prefix}-otp-disabled-field`} maxLength={6} disabled>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>
            This OTP field is currently disabled.
          </FieldDescription>
        </Field>
      </FieldGroup>
    </Example>
  )
}

function HorizontalFields() {
  const prefix = useId()
  const basicItems = [
    { label: "Select a fruit", value: null },
    { label: "Apple", value: "apple" },
    { label: "Banana", value: "banana" },
    { label: "Orange", value: "orange" },
  ]

  return (
    <Example title="Horizontal Fields">
      <FieldGroup className="**:data-[slot=field-content]:min-w-48">
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-horizontal-input`}>Username</FieldLabel>
            <FieldDescription>Enter your preferred username.</FieldDescription>
          </FieldContent>
          <Input id={`${prefix}-horizontal-input`} placeholder="johndoe" />
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-horizontal-textarea`}>Bio</FieldLabel>
            <FieldDescription>
              Write a short description about yourself.
            </FieldDescription>
          </FieldContent>
          <Textarea
            id={`${prefix}-horizontal-textarea`}
            placeholder="Tell us about yourself..."
          />
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-horizontal-switch`}>
              Email Notifications
            </FieldLabel>
            <FieldDescription>
              Receive email updates about your account.
            </FieldDescription>
          </FieldContent>
          <Switch id={`${prefix}-horizontal-switch`} />
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-horizontal-select`}>Favorite Fruit</FieldLabel>
            <FieldDescription>Choose your favorite fruit.</FieldDescription>
          </FieldContent>
          <Select items={basicItems}>
            <SelectTrigger id={`${prefix}-horizontal-select`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {basicItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`${prefix}-horizontal-native-select`}>Country</FieldLabel>
            <FieldDescription>Select your country.</FieldDescription>
          </FieldContent>
          <NativeSelect id={`${prefix}-horizontal-native-select`}>
            <NativeSelectOption value="">Select a country</NativeSelectOption>
            <NativeSelectOption value="us">United States</NativeSelectOption>
            <NativeSelectOption value="uk">United Kingdom</NativeSelectOption>
            <NativeSelectOption value="ca">Canada</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel id={`${prefix}-horizontal-slider-label`}>Volume</FieldLabel>
            <FieldDescription>Adjust the volume level.</FieldDescription>
          </FieldContent>
          <Slider aria-labelledby={`${prefix}-horizontal-slider-label`} defaultValue={[50]} max={100} />
        </Field>
      </FieldGroup>
    </Example>
  )
}
