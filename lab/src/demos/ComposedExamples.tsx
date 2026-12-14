import { Form } from "@base-ui/react/form";
import { Button } from "@/components/ui/button";
import { DirectionProvider } from "@/components/ui/direction";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { SearchIcon } from "lucide-react";
import { useState } from "react";
import { Example, ExampleWrapper } from "./example";

export function DirectionExample() {
  return (
    <ExampleWrapper>
      {(["ltr", "rtl"] as const).map((direction) => (
        <Example title={direction.toUpperCase()} key={direction}>
          <DirectionProvider direction={direction}>
            <div dir={direction}>
              <InputGroup>
                <InputGroupInput aria-label="Search" placeholder={direction === "ltr" ? "Search" : "بحث"} />
                <InputGroupAddon><SearchIcon /></InputGroupAddon>
              </InputGroup>
            </div>
          </DirectionProvider>
        </Example>
      ))}
    </ExampleWrapper>
  );
}

export function FormExample() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <ExampleWrapper>
      <Example title="Submit and validate">
        <Form onFormSubmit={() => setSubmitted(true)} className="w-full">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="form-email">Email</FieldLabel>
              <Input id="form-email" name="email" type="email" required autoComplete="email" />
              <FieldDescription>An email address is required.</FieldDescription>
            </Field>
            <Button type="submit">Subscribe</Button>
            {submitted && <p role="status">Subscription saved.</p>}
          </FieldGroup>
        </Form>
      </Example>
    </ExampleWrapper>
  );
}
