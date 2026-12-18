import { useId } from "react";
import { cn } from "cn";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Example, ExampleWrapper } from "./example";

const appearances = [
  { id: "card-example-filled", title: "Filled", appearance: undefined },
  { id: "card-example-filled-alternative", title: "Filled alternative", appearance: "fluent-card-filled-alternative" },
  { id: "card-example-outline", title: "Outline", appearance: "fluent-card-outline" },
  { id: "card-example-subtle", title: "Subtle", appearance: "fluent-card-subtle" },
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
              className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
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
  const prefix = useId();
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {appearances.map(({ id, title, appearance }) => {
        const checkboxId = `${prefix}-${id}`;
        return (
          <Card key={id} className={cn("relative", appearance)}>
            <CardHeader>
              <CardTitle>
                <label htmlFor={checkboxId}
                  className={disabled ? undefined : "cursor-pointer after:absolute after:inset-0"}>
                  {title}
                </label>
              </CardTitle>
              <CardAction>
                <input id={checkboxId} type="checkbox" data-card-selection disabled={disabled}
                  className="relative z-10 size-4 accent-primary disabled:cursor-not-allowed" />
              </CardAction>
            </CardHeader>
            <CardContent>Weekly report</CardContent>
          </Card>
        );
      })}
    </div>
  );
}
