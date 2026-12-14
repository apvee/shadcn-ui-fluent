import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { CopyIcon } from "lucide-react";
import { Example, ExampleWrapper } from "./example";

export function CarouselVariants() {
  return (
    <ExampleWrapper>
      <Example title="Vertical">
        <Carousel orientation="vertical" className="mx-auto my-10 w-full max-w-xs">
          <CarouselContent className="h-48">
            {["First slide", "Second slide", "Third slide"].map((item) => (
              <CarouselItem key={item}><div className="grid h-full place-items-center rounded-lg border">{item}</div></CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </Example>
    </ExampleWrapper>
  );
}

export function FieldVariants() {
  return (
    <ExampleWrapper>
      {(["vertical", "responsive"] as const).map((orientation) => (
        <Example title={orientation === "vertical" ? "Vertical and legend" : "Responsive"} key={orientation}>
          <FieldSet className="w-full">
            <FieldLegend variant={orientation === "vertical" ? "legend" : "label"}>Notifications</FieldLegend>
            <FieldGroup>
              <Field orientation={orientation}>
                <Checkbox id={`field-${orientation}`} />
                <FieldLabel htmlFor={`field-${orientation}`}>Weekly summary</FieldLabel>
              </Field>
            </FieldGroup>
          </FieldSet>
        </Example>
      ))}
    </ExampleWrapper>
  );
}

export function InputGroupVariants() {
  return (
    <ExampleWrapper>
      <Example title="Button sizes">
        {(["xs", "sm", "icon-xs", "icon-sm"] as const).map((size) => (
          <InputGroup key={size}>
            <InputGroupInput readOnly value={size} aria-label={`Input group with a ${size} button`} />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size={size} aria-label={`Copy ${size}`}
                onClick={() => void navigator.clipboard.writeText(size)}>
                <CopyIcon />{size.startsWith("icon") ? null : "Copy"}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        ))}
      </Example>
    </ExampleWrapper>
  );
}
