import { useId } from "react";
import { cn } from "cn";
import { MapPin } from "lucide-react";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Example, ExampleWrapper } from "./example";

type FieldKind = "input" | "combobox" | "select" | "textarea" | "input-group" | "input-group-textarea" | "native-select";

const appearances = [
  { title: "Outline", appearance: undefined, native: undefined },
  { title: "Underline", appearance: "rounded-none border-x-0 border-t-0", native: "[&>select]:rounded-none [&>select]:border-x-0 [&>select]:border-t-0" },
  { title: "Filled lighter", appearance: "bg-background dark:bg-background border-transparent", native: "[&>select]:bg-background [&>select]:border-transparent" },
  { title: "Filled darker", appearance: "bg-muted dark:bg-muted border-transparent", native: "[&>select]:bg-muted [&>select]:border-transparent" },
];

const states: { title: string; invalid?: boolean; disabled?: boolean; readOnly?: boolean }[] = [
  { title: "Editable" },
  { title: "Error", invalid: true },
  { title: "Disabled", disabled: true },
];

const textStates = [...states, { title: "Read only", readOnly: true }];

const cities = ["Milan", "Rome", "Turin"];
const selectItems = cities.map((city) => ({ label: city, value: city }));

function AppearanceField({ kind, id, appearance, invalid, disabled, readOnly }: {
  kind: FieldKind;
  id: string;
  appearance?: string;
  readOnly?: boolean;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const fieldProps = { id, "aria-invalid": invalid, disabled, readOnly };

  if (kind === "input") {
    return <Input {...fieldProps} className={appearance} defaultValue="Milan" />;
  }

  if (kind === "textarea") {
    return <Textarea {...fieldProps} className={appearance} defaultValue="Notes from the visit to Milan" />;
  }

  if (kind === "input-group") {
    return (
      <InputGroup className={appearance}>
        <InputGroupInput {...fieldProps} defaultValue="Milan" />
        <InputGroupAddon><MapPin aria-hidden="true" /></InputGroupAddon>
      </InputGroup>
    );
  }

  if (kind === "input-group-textarea") {
    const descriptionId = `${id}-description`;
    return (
      <form>
        <InputGroup className={appearance}>
          <InputGroupTextarea {...fieldProps} aria-describedby={descriptionId} defaultValue="Notes from the visit to Milan" />
          <InputGroupAddon align="block-end" className="flex-wrap justify-between">
            <InputGroupText id={descriptionId}>Visible to the team</InputGroupText>
            <InputGroupButton type="reset" variant="ghost" disabled={disabled}>Reset</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    );
  }

  if (kind === "native-select") {
    return (
      <NativeSelect {...fieldProps} className={cn("w-full", appearance)} defaultValue="Milan">
        {cities.map((city) => <NativeSelectOption key={city} value={city}>{city}</NativeSelectOption>)}
      </NativeSelect>
    );
  }

  if (kind === "combobox") {
    return (
      <Combobox items={cities} defaultValue="Milan" disabled={disabled}>
        <ComboboxInput {...fieldProps} className={cn("w-full", appearance)} />
        <ComboboxContent>
          <ComboboxEmpty>No cities found.</ComboboxEmpty>
          <ComboboxList>
            {(city) => <ComboboxItem key={city} value={city}>{city}</ComboboxItem>}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    );
  }

  return (
    <Select items={selectItems} defaultValue="Milan" disabled={disabled}>
      <SelectTrigger {...fieldProps} className={cn("w-full", appearance)}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {cities.map((city) => <SelectItem key={city} value={city}>{city}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function FieldAppearances({ kind }: { kind: FieldKind }) {
  const prefix = useId();
  const examples = kind === "input" || kind === "textarea" ? textStates : states;
  const multiline = kind === "textarea" || kind === "input-group-textarea";

  return (
    <ExampleWrapper>
      <Example fluent containerClassName="md:col-span-2"
        usage={`<FieldAppearances kind="${kind}" />`}
        title={kind === "input-group-textarea" ? "Fluent appearances with a textarea and an add-on" : "Fluent appearances"}>
        <div className={`grid w-full grid-cols-2 gap-4 ${multiline ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          {appearances.map(({ title, appearance, native }, appearanceIndex) => {
            if (multiline && title === "Underline") return null;
            const classes = kind === "native-select" ? native : appearance;
            return (
              <section aria-label={title} className="grid min-w-0 content-start gap-3" key={title}>
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  {classes && <code className="font-sans text-xs wrap-anywhere text-muted-foreground">{classes}</code>}
                </div>
                {examples.map(({ title: stateTitle, invalid, disabled, readOnly }, stateIndex) => {
                  const id = `${kind}-${prefix}-appearance-${appearanceIndex}-${stateIndex}`;
                  return (
                    <Field key={stateTitle} data-invalid={invalid} data-disabled={disabled}>
                      <FieldLabel htmlFor={id}>{stateTitle}</FieldLabel>
                      <AppearanceField kind={kind} id={id} appearance={classes} invalid={invalid} disabled={disabled} readOnly={readOnly} />
                    </Field>
                  );
                })}
              </section>
            );
          })}
        </div>
      </Example>
    </ExampleWrapper>
  );
}

export default FieldAppearances;
