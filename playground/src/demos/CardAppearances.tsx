import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Example, ExampleWrapper } from "./example";

const appearances = [
  { id: "card-example-filled", title: "Filled", appearance: undefined },
  { id: "card-example-filled-alternative", title: "Filled alternative", appearance: "filled-alternative" },
  { id: "card-example-outline", title: "Outline", appearance: "outline" },
  { id: "card-example-subtle", title: "Subtle", appearance: "subtle" },
];

const selectionExamples = [
  { title: "Selectable cards", disabled: false },
  { title: "Disabled cards", disabled: true },
];

export default function CardAppearances() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example fluent title="Fluent appearances">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {appearances.map(({ id, title, appearance }) => (
            <Card key={id} id={id} tabIndex={-1} data-appearance={appearance}>
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                {appearance && <code className="font-sans text-xs wrap-anywhere text-muted-foreground">data-appearance="{appearance}"</code>}
              </CardHeader>
              <CardContent>Weekly report</CardContent>
            </Card>
          ))}
        </div>
      </Example>
      <Example fluent title="Clickable cards">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {appearances.map(({ id, title, appearance }) => (
            <a key={id} href={`#${id}`} aria-label={`Go to the ${title} example`}
              className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Card data-appearance={appearance}>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent>View example</CardContent>
              </Card>
            </a>
          ))}
        </div>
      </Example>
      {selectionExamples.map(({ title: sectionTitle, disabled }) => (
        <Example fluent key={sectionTitle} title={sectionTitle}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {appearances.map(({ id, title, appearance }) => {
              const checkboxId = `${id}-${disabled ? "disabled" : "selection"}`;
              return (
                <Card key={id} data-appearance={appearance} className="relative">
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
        </Example>
      ))}
    </ExampleWrapper>
  );
}
