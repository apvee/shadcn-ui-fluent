import { Form } from "@base-ui/react/form";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useId, useState } from "react";
import { Example, ExampleWrapper } from "@/demos/example";

export default function FormExample() {
  const id = useId();
  const [submitted, setSubmitted] = useState(false);
  return (
    <ExampleWrapper>
      <Example title="Submit and validate">
        <Form onFormSubmit={() => setSubmitted(true)} className="w-full">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={id}>Email</FieldLabel>
              <Input id={id} name="email" type="email" required autoComplete="email" />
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
