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
  { title: "Outline", appearance: undefined },
  { title: "Underline", appearance: "underline" },
  { title: "Filled lighter", appearance: "filled-lighter" },
  { title: "Filled darker", appearance: "filled-darker" },
];

const states = [
  { title: "Modificabile" },
  { title: "Errore", invalid: true },
  { title: "Disabilitato", disabled: true },
];

const cities = ["Milano", "Roma", "Torino"];
const selectItems = cities.map((city) => ({ label: city, value: city }));

function AppearanceField({ kind, id, appearance, invalid, disabled }: {
  kind: FieldKind;
  id: string;
  appearance?: string;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const fieldProps = { id, "aria-invalid": invalid, disabled };

  if (kind === "input") {
    return <Input {...fieldProps} data-appearance={appearance} defaultValue="Milano" />;
  }

  if (kind === "textarea") {
    return <Textarea {...fieldProps} data-appearance={appearance} defaultValue="Note sulla visita a Milano" />;
  }

  if (kind === "input-group") {
    return (
      <InputGroup data-appearance={appearance}>
        <InputGroupInput {...fieldProps} defaultValue="Milano" />
        <InputGroupAddon><MapPin aria-hidden="true" /></InputGroupAddon>
      </InputGroup>
    );
  }

  if (kind === "input-group-textarea") {
    const descriptionId = `${id}-description`;
    return (
      <form>
        <InputGroup data-appearance={appearance}>
          <InputGroupTextarea {...fieldProps} aria-describedby={descriptionId} defaultValue="Note sulla visita a Milano" />
          <InputGroupAddon align="block-end" className="flex-wrap justify-between">
            <InputGroupText id={descriptionId}>Visibili al team</InputGroupText>
            <InputGroupButton type="reset" variant="ghost" disabled={disabled}>Ripristina</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    );
  }

  if (kind === "native-select") {
    return (
      <NativeSelect {...fieldProps} data-appearance={appearance} className="w-full" defaultValue="Milano">
        {cities.map((city) => <NativeSelectOption key={city} value={city}>{city}</NativeSelectOption>)}
      </NativeSelect>
    );
  }

  if (kind === "combobox") {
    return (
      <Combobox items={cities} defaultValue="Milano" disabled={disabled}>
        <ComboboxInput {...fieldProps} data-appearance={appearance} className="w-full" />
        <ComboboxContent>
          <ComboboxEmpty>Nessuna città trovata.</ComboboxEmpty>
          <ComboboxList>
            {(city) => <ComboboxItem key={city} value={city}>{city}</ComboboxItem>}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    );
  }

  return (
    <Select items={selectItems} defaultValue="Milano" disabled={disabled}>
      <SelectTrigger {...fieldProps} data-appearance={appearance} className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {cities.map((city) => <SelectItem key={city} value={city}>{city}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export default function FieldAppearances({ kind }: { kind: FieldKind }) {
  const multiline = kind === "textarea" || kind === "input-group-textarea";
  const title = kind === "input-group-textarea" ? "Aspetti Fluent con Textarea e addon" : "Aspetti Fluent";

  return (
    <ExampleWrapper>
      <Example title={title} containerClassName="md:col-span-2">
        <div className={`grid w-full grid-cols-2 gap-4 ${multiline ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          {appearances.map(({ title, appearance }, appearanceIndex) => multiline && appearance === "underline" ? null : (
            <section aria-label={title} className="grid min-w-0 content-start gap-3" key={title}>
              <div>
                <h3 className="text-sm font-semibold">{title}</h3>
                {appearance && <code className="font-sans text-xs wrap-anywhere text-muted-foreground">data-appearance="{appearance}"</code>}
              </div>
              {states.map(({ title: stateTitle, invalid, disabled }, stateIndex) => {
                const id = `${kind}-appearance-${appearanceIndex}-${stateIndex}`;
                return (
                  <Field key={stateTitle} data-invalid={invalid} data-disabled={disabled}>
                    <FieldLabel htmlFor={id}>{stateTitle}</FieldLabel>
                    <AppearanceField kind={kind} id={id} appearance={appearance} invalid={invalid} disabled={disabled} />
                  </Field>
                );
              })}
            </section>
          ))}
        </div>
      </Example>
    </ExampleWrapper>
  );
}
