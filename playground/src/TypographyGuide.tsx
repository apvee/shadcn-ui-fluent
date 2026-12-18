import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { typographyClasses, typographyRoles } from "./reference/fluent";
import type { PlaygroundTheme } from "./usePlaygroundTheme";

const ProviderSample = lazy(() => import("./TypographyProviderSample"));

export default function TypographyGuide({ skin, mode, activeAccent }: Pick<PlaygroundTheme, "skin" | "mode" | "activeAccent">) {
  const list = useRef<HTMLUListElement>(null);
  const [metrics, setMetrics] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ role: keyof typeof typographyClasses; copied: boolean }>();
  const [showProvider, setShowProvider] = useState(false);

  useLayoutEffect(() => {
    const samples = list.current!.querySelectorAll("[data-role-sample] > span:first-of-type");
    setMetrics(Array.from(samples, sample => {
      const style = getComputedStyle(sample);
      return [style.fontSize, style.lineHeight, style.fontWeight].join(" / ");
    }));
  }, [skin, mode]);

  async function copy(role: keyof typeof typographyClasses) {
    try {
      await navigator.clipboard.writeText(typographyClasses[role]);
      setFeedback({ role, copied: true });
    } catch {
      setFeedback({ role, copied: false });
    }
  }

  return (
    <section id="fluent-typography" data-example-title="Fluent typography" data-fluent-example
      tabIndex={-1} aria-labelledby="role-heading" className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6 lg:p-12">
      <h2 id="role-heading" className="text-xl font-semibold">Fluent typography</h2>
      <p className="max-w-prose text-sm">
        Choose a tag for its meaning and copy a role for its appearance.
        Each sample shows the current size, line height and weight.
        In Fluent scopes, the default text and monospace fonts follow the provider.
        The roles preserve your letter spacing and font features.
        {skin === "nova" && " In Nova the class has no effect. Switch to Fluent Design to apply the roles."}
      </p>
      <code className="block text-sm [overflow-wrap:anywhere]">{'<h2 className="fluent-type-large-title">Project settings</h2>'}</code>
      <ul ref={list} className="@container divide-y rounded-xl bg-background px-4 [overflow-wrap:anywhere]">
        {typographyRoles.map((role, index) => (
          <li key={role} data-role-sample={role} className="grid items-center gap-2 py-4 @min-[42rem]:grid-cols-[14rem_minmax(0,1fr)_auto]">
            <div className="flex items-center gap-1">
              <code className="text-sm">{typographyClasses[role]}</code>
              <Button size="icon-sm" variant="ghost" aria-label={`Copy ${typographyClasses[role]}`} onClick={() => copy(role)}>
                {feedback?.role === role && feedback.copied ? <CheckIcon /> : <CopyIcon />}
              </Button>
            </div>
            <span className={typographyClasses[role]}>Project settings</span>
            <span className="text-xs text-muted-foreground tabular-nums">{metrics[index]}</span>
            {feedback?.role === role && !feedback.copied && (
              <code className="col-span-full select-all text-sm">{typographyClasses[role]}</code>
            )}
          </li>
        ))}
      </ul>
      <span role="status" className="sr-only">
        {feedback && (feedback.copied ? `Copied ${typographyClasses[feedback.role]}` : "Copy the class manually from the selected row.")}
      </span>
      <div className="space-y-2 rounded-xl bg-background p-4 [overflow-wrap:anywhere]">
        <h3 className="font-semibold">Compare overrides</h3>
        <p>Plain text</p>
        <p className="fluent-type-unknown">An unknown role keeps the same styles.</p>
        <p className="fluent-type-caption-1 font-semibold">Caption with an explicit font-semibold utility</p>
        <details onToggle={event => setShowProvider(event.currentTarget.open)}>
          <summary className="font-medium">Try a nested FluentProvider</summary>
          {showProvider && <Suspense fallback={<p>Loading example…</p>}><ProviderSample mode={mode} activeAccent={activeAccent} /></Suspense>}
        </details>
      </div>
    </section>
  );
}
