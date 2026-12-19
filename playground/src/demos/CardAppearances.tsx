import { useId } from "react";
import { cn } from "cn";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Example, ExampleWrapper } from "./example";

const appearances = [
  { id: "card-example-filled", title: "Filled", appearance: undefined },
  { id: "card-example-filled-alternative", title: "Filled alternative", appearance: "bg-muted" },
  { id: "card-example-outline", title: "Outline", appearance: "border border-border shadow-none ring-0" },
  { id: "card-example-subtle", title: "Subtle", appearance: "bg-transparent shadow-none ring-0" },
];

export default function CardAppearances() {
  const prefix = useId();
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example fluent title="Fluent appearances">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {appearances.map(({ id, title, appearance }) => (
            <Card key={id} id={`${prefix}-${id}`} tabIndex={-1} className={appearance}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                {appearance && <code className="font-sans text-xs wrap-anywhere text-muted-foreground">{appearance}</code>}
              </CardHeader>
              <CardContent>Weekly report</CardContent>
            </Card>
          ))}
        </div>
      </Example>
      <Example fluent title="Clickable cards">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {appearances.map(({ id, title, appearance }) => (
            <a key={id} href={`#${prefix}-${id}`} aria-label={`Go to the ${title} example`}
              className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
              <Card className={appearance}>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent>View example</CardContent>
              </Card>
            </a>
          ))}
        </div>
      </Example>
      <Example fluent title="Selectable cards">
        <SelectionCards />
      </Example>
      <Example fluent title="Disabled cards">
        <SelectionCards disabled />
      </Example>
    </ExampleWrapper>
  );
}

function SelectionCards({ disabled = false }: { disabled?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {appearances.map(({ id, title, appearance }) => (
        <Card key={id} className={cn("relative has-checked:ring-2 has-checked:ring-primary has-disabled:opacity-50", appearance)}>
          <CardHeader>
            <CardTitle>
              <label className={cn("flex items-start justify-between gap-1", !disabled && "after:absolute after:inset-0")}>
                {title}
                <input type="checkbox" disabled={disabled} className="relative z-10 size-4 accent-primary" />
              </label>
            </CardTitle>
          </CardHeader>
          <CardContent>Weekly report</CardContent>
        </Card>
      ))}
    </div>
  );
}
