import { lazy, Suspense, useRef, useState } from "react";
import { HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { customUtilities } from "./reference/fluent-utilities";

const Transcript = lazy(() => import("./TranscriptExample"));

function Treatment({ item }: { item: typeof customUtilities[number] }) {
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(item.example);
      setFeedback("Copied");
    } catch {
      setFeedback("Select the example below to copy it manually.");
    }
  }
  return (
    <details data-utility={item.name} className="min-w-0 py-2">
      <summary className="wrap-anywhere">
        <code className="text-sm font-semibold">{item.name}</code>
        <span className="ms-2 text-sm text-muted-foreground">{item.target}</span>
      </summary>
      <div className="grid min-w-0 grid-cols-1 gap-2 pt-2 text-sm wrap-anywhere">
        <p><strong>{item.properties}.</strong> {item.states}</p>
        <p>Pairs with {item.compatible.charAt(0).toLowerCase() + item.compatible.slice(1)}. {item.limitations}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" aria-label={`Copy ${item.name} example`} onClick={copy}>Copy example</Button>
          <span role="status">{feedback}</span>
        </div>
        <pre className="select-all"><code>{item.example}</code></pre>
      </div>
    </details>
  );
}

export function FluentUtilitiesGuide() {
  const [invalid, setInvalid] = useState(true);
  const [pinned, setPinned] = useState(false);
  const pinButton = useRef<HTMLButtonElement>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  return (
    <section id="fluent-utilities" className="min-w-0 wrap-anywhere" aria-labelledby="utility-heading" tabIndex={-1}>
      <h2 id="utility-heading">Style a copied block</h2>
      <p>
        A copied Button picks up Fluent automatically. Give a stock Alert a warning class on the caller.
        For your own elements, start with ordinary Tailwind layout and add one treatment per property.
        Try Tab and Space on Pin report. The check mark stays visible when you switch back to Nova.
      </p>
      <div data-sample="" className="grid grid-cols-1 gap-4 wrap-anywhere rounded-lg border fluent-border-subtle bg-card px-(--space-x-md) py-(--space-y-md) text-card-foreground shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong>Storage report</strong>
          <span className="fluent-foreground-brand inline-flex items-center gap-1">
            <HardDrive className="size-4" aria-hidden="true" />8 GB available
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="fluent-status-success rounded-sm px-1">Saved</span>
          <span className="fluent-status-warning rounded-sm px-1">Expires tomorrow</span>
          <span className="fluent-status-error rounded-sm px-1">Import failed</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a className="fluent-link fluent-focus" href="#interaction-states">Review settings</a>
          <button ref={pinButton} type="button" aria-pressed={pinned} onClick={() => setPinned(!pinned)}
            className="fluent-interactive fluent-border-interactive border fluent-focus-inset fluent-type-caption-1 rounded-md px-3 py-2 transition-colors motion-reduce:transition-none">
            {pinned && <span aria-hidden="true">✓ </span>}Pin report
          </button>
          <button type="button" disabled className="fluent-interactive-subtle rounded-md px-3 py-2 not-in-[.fluent]:disabled:opacity-50">Archive</button>
          <Button disabled={!pinned} onClick={() => {
            setPinned(false);
            pinButton.current?.focus();
          }}>Clear pin</Button>
        </div>
      </div>
      <div data-sample="" className="grid gap-3 wrap-anywhere">
        <h3 className="font-semibold">Compare text and surfaces</h3>
        <p>
          Use color alone on a neutral surface. Prefer the paired label above when the background
          changes, such as a hovered payment row. Edit the invalid address to clear its message.
        </p>
        <div className="flex flex-wrap gap-3">
          <span className="fluent-foreground-success">Saved</span>
          <span className="fluent-foreground-warning">Needs action</span>
          <span className="fluent-foreground-error">Failed to send</span>
        </div>
        <div className="grid max-w-md gap-1">
          <label htmlFor="report-email">Report email</label>
          <input id="report-email" className="min-w-0 rounded-lg border border-input px-2 py-1 fluent-focus"
            type="email" placeholder="name@example.org" defaultValue="alex" required
            onChange={event => setInvalid(!event.currentTarget.validity.valid)}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? "report-error" : undefined} />
          {invalid && <span className="fluent-foreground-invalid" id="report-error">Enter a valid address.</span>}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <aside className="fluent-surface-brand-subtle rounded-lg p-4">3 files ready for review</aside>
          <aside className="fluent-surface-inverted rounded-lg p-4">
            Export complete. <a href="#interaction-states" className="underline focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-2">Review controls</a>
          </aside>
        </div>
      </div>
      <h3 className="font-semibold">Mix stock components with custom text</h3>
      <pre><code>{`import { Alert, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export function StorageReport() {
  return (
    <div className="rounded-lg border border-border bg-card text-card-foreground shadow-md px-(--space-x-md) py-(--space-y-md)">
      <Alert className="fluent-intent-warning">
        <AlertTitle>Subscription expiring</AlertTitle>
      </Alert>
      <span className="fluent-type-caption-1 fluent-foreground-warning">Needs action</span>
      <Button type="button">Review settings</Button>
    </div>
  )
}`}</code></pre>
      <details onToggle={event => setShowTranscript(event.currentTarget.open)}>
        <summary className="font-medium">Try the transcript outline</summary>
        <p className="my-3">
          This adapted message scroller keeps the stock Button and opens a popover. Choose a question
          to scroll to it. An underline marks the current location. Escape returns focus to the trigger.
        </p>
        {showTranscript && <Suspense fallback={<p>Loading transcript…</p>}><Transcript /></Suspense>}
      </details>

      <h3 className="font-semibold">Custom classes</h3>
      <p>
        Open any class to copy its JSX. Use these examples inside a Fluent provider. In Nova, native
        controls retain browser behavior and these treatments have no effect. Keep your own handlers,
        accessible names and disabled checks. Give disabled links no destination and prevent activation.
      </p>
      <p>
        Tailwind detects complete class names in scanned files. Select a literal from a map before
        calling <code>cn()</code>. Building names from fragments can drop the CSS. Two competing
        Fluent classes may both survive the merge. Use plain names on stock components. Responsive
        variants such as <code>md:fluent-type-title-1</code> work on generated text utilities.
      </p>
      <div className="grid min-w-0 gap-4">
        {[...new Set(customUtilities.map(item => item.family))].map(family => (
          <div className="min-w-0" key={family}>
            <h4 className="font-semibold">{family}</h4>
            <div className="divide-y">
              {customUtilities.filter(item => item.family === family).map(item => <Treatment key={item.name} item={item} />)}
            </div>
          </div>
        ))}
      </div>
      <details className="border-t fluent-border-subtle pt-3">
        <summary className="font-medium">Use standard utilities and exact tokens</summary>
        <p className="my-3">
          Prefer semantic colors like <code>bg-muted text-foreground</code> for information and
          <code> text-muted-foreground</code> for secondary text. Read <code>var(--primary)</code> for
          the primary fill. In Fluent scopes, the 53 managed aliases also work in CSS.
          For example, <code>var(--color-primary)</code> reads the same fill.
          Inside Fluent, read case-sensitive native tokens such as <code>var(--colorBrandBackground)</code>.
          Supply <code>--colorBrandBackground</code> at a boundary to change that fill.
        </p>
        <p className="my-3">
          With CSS length division, <code>gap-3</code> reads horizontal and vertical M independently.
          Use pixel lengths for all 20 Fluent spacing tokens. Numeric steps scale with the root font.
          Use <code>px-(--space-x-md)</code> for the exact horizontal M value.
          Tailwind supplies unmapped steps, structural sizes and the fallback in older browsers.
        </p>
        <pre><code>{`<label className="block">
  Reference
  <input placeholder="Invoice number" disabled
    className="border border-input rounded-lg disabled:opacity-50 in-[.fluent]:placeholder:text-(color:--colorNeutralForeground4)" />
</label>
<label className="has-[:focus-visible]:outline-2">
  <input type="radio" name="delivery" className="sr-only peer" />
  <span className="peer-checked:underline">Email</span>
</label>
<div className="transition-colors duration-(--duration-fast) motion-reduce:transition-none">
  <span className="text-foreground in-[.fluent]:text-(color:--colorNeutralForeground2)">Updated today</span>
</div>`}</code></pre>
        <p className="mt-3">
          Use stock Button for primary actions, Skeleton while loading and Dialog for overlays.
          Keep layout, hit targets and input behavior with the control. Respect reduced motion in
          JavaScript scroll handlers too.
        </p>
      </details>
    </section>
  );
}
