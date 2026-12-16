import { Form } from "@base-ui/react/form";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Example, ExampleWrapper } from "@/demos/example";

export default function FormExample() {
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
