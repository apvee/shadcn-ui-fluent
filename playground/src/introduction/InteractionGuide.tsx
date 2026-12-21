import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Navigate } from "../catalog/navigation";

export function InteractionGuide({ navigate }: { navigate: Navigate }) {
  const [state, setState] = useState("default");
  const disabled = state === "disabled";
  const invalid = state === "invalid";
  return (
    <section id="interaction-states" className="outline-offset-4" tabIndex={-1} data-example-title="Interaction states" aria-labelledby="interaction-heading">
      <h2 id="interaction-heading">Interaction states</h2>
      <p>
        Edit the project name and switch between Nova and Fluent Design. Your text stays in place.
        Try Tab for keyboard focus, hover over Reset or hold it down to see the pressed state.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="control-state" className="text-sm font-medium">Control state</label>
        <NativeSelect id="control-state" value={state} onChange={event => setState(event.target.value)}>
          <NativeSelectOption value="default">Default</NativeSelectOption>
          <NativeSelectOption value="invalid">Invalid input</NativeSelectOption>
          <NativeSelectOption value="readonly">Read-only input</NativeSelectOption>
          <NativeSelectOption value="disabled">Disabled</NativeSelectOption>
        </NativeSelect>
      </div>
      <form className="group/guide grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-end gap-2" onSubmit={event => event.preventDefault()}>
        <Field data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
          <FieldLabel htmlFor="project-name">Project name</FieldLabel>
          <Input id="project-name" defaultValue="Design review" disabled={disabled} readOnly={state === "readonly"}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? "project-error" : undefined} />
        </Field>
        <Button type="reset" disabled={disabled}>Reset</Button>
        {invalid && <span id="project-error" className="col-span-full text-sm text-destructive in-[.fluent]:text-(--colorPaletteRedForeground1)">Example error — this name is already in use.</span>}
        <div className="col-span-full grid min-h-10 text-sm text-muted-foreground">
          <span>
            Input · {disabled ? "Disabled" : invalid ? "Invalid" : state === "readonly" ? "Read-only" : "Default"}
            <span className="ms-2 hidden group-has-[input:hover]/guide:inline">Hover</span>
            <span className="ms-2 hidden group-has-[input:focus-visible]/guide:inline">Focus visible</span>
          </span>
          <span>
            Button · {disabled ? "Disabled" : "Enabled"}
            <span className="ms-2 hidden group-has-[button:hover]/guide:inline">Hover</span>
            <span className="ms-2 hidden group-has-[button:focus-visible]/guide:inline">Focus visible</span>
            <span className="ms-2 hidden group-has-[button:active]/guide:inline">Pressed</span>
          </span>
        </div>
      </form>
      <p>
        Compare selection in <a href="?component=tabs" onClick={event => navigate(event, { view: "component", name: "tabs" })}>Tabs</a> and{" "}
        <a href="?component=sidebar" onClick={event => navigate(event, { view: "component", name: "sidebar" })}>Sidebar</a>.
        Open a <a href="?component=dialog" onClick={event => navigate(event, { view: "component", name: "dialog" })}>Dialog</a> and press Escape to check that focus returns to its trigger.
      </p>
      <p>Explore the <a href="?view=gallery" onClick={event => navigate(event, { view: "gallery" })}>Gallery</a> for full examples, from a booking form to a dashboard chart.</p>
    </section>
  );
}
