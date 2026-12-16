import { lazy, Suspense, useState, type MouseEvent } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ProviderSkeleton } from "./LoadingSkeletons";

const ProviderExample = lazy(() => import("./ProviderExample"));

type IntroductionProps = {
  mode: "light" | "dark";
  repository: string;
  navigate: (event: MouseEvent<HTMLAnchorElement>, destination: { view: "gallery" }) => void;
};

export function Introduction({ repository, navigate, mode }: IntroductionProps) {
  const [showExample, setShowExample] = useState(false);
  return (
    <article className="playground-introduction">
      <p className="text-lg leading-relaxed">
        Explore Fluent Design on the shadcn/ui Base Nova components you already use.
        The theme changes their appearance while keeping the same markup, props and keyboard behavior.
      </p>

      <section>
        <h2>Compare the same controls</h2>
        <p>
          Edit the project name, then switch between Nova and Fluent Design in the header.
          Your text stays in place. Try a different Fluent accent and tab through the controls to compare focus indicators.
        </p>
        <form className="flex max-w-md items-end gap-2 py-2" onSubmit={(event) => event.preventDefault()}>
          <Field className="min-w-0">
            <FieldLabel htmlFor="project-name">Project name</FieldLabel>
            <Input id="project-name" defaultValue="Design review" />
          </Field>
          <Button type="reset">Reset</Button>
        </form>
        <p>
          Open the <a href="?view=gallery" onClick={(event) => navigate(event, { view: "gallery" })}>Gallery</a> to
          compare full examples, from a booking form to a dashboard chart.
        </p>
      </section>

      <section>
        <h2>What changes with Fluent</h2>
        <p>
          Base Nova keeps the layout and spacing familiar. Fluent Design tokens set colors,
          typography, corner radii and shadows. Microsoft Copilot inspired the softer shapes of controls
          and panels. A few targeted CSS rules refine details like hover and pressed states.
          The goal is a visual balance between Nova and Fluent, without aiming for a pixel-perfect match.
        </p>
      </section>

      <section>
        <h2>Use the theme in your app</h2>
        <p>
          Follow the <a href={`${repository}/blob/main/README.md#install-into-an-existing-base-nova-app`}>installation guide<ArrowUpRightIcon aria-hidden="true" className="inline size-4" /></a>,
          then add <code>data-skin="fluent"</code> to the app root or a section.
          Add the <code>dark</code> class to the same element for dark mode. Remove the attribute to return to Nova.
        </p>
        <pre><code>{`<section data-skin="fluent">
  <Button>Continue</Button>
</section>`}</code></pre>
        <p>
          Keep your Base Nova <code>components.json</code>. The registry installs the CSS and maps
          Tailwind utilities such as <code>bg-primary</code> to theme variables. Review the changes
          to your existing aliases before committing them.
        </p>
      </section>

      <section>
        <h2>Find the right prop</h2>
        <p>
          Open a component and follow <strong>API Reference</strong> to search its parts by prop name.
          Each part lists its own options alongside properties inherited from React or its underlying library.
          Look for <strong>Fluent extensions</strong> to see which attributes change its appearance.
          For example, <code>{'<Card data-appearance="outline">'}</code> adds a stroke in Fluent mode.
        </p>
      </section>

      <section>
        <h2>Share a palette with FluentProvider</h2>
        <p>
          The light and dark web palettes work with CSS alone. If your app already uses Fluent UI React,
          wrap the interface in <code>FluentProvider</code> to share its tokens. Keep the provider theme
          and the <code>dark</code> class in sync.
        </p>
        <pre><code>{`import { FluentProvider, webDarkTheme, webLightTheme } from "@fluentui/react-components"

<FluentProvider theme={dark ? webDarkTheme : webLightTheme}>
  <div data-skin="fluent" className={dark ? "dark" : ""}>
    <App />
  </div>
</FluentProvider>`}</code></pre>
        <p>
          A nested provider updates the palette for its descendants automatically. If you set Fluent
          variables yourself on a descendant, add <code>data-token-boundary</code> to that element
          so the theme resolves its aliases there.
        </p>

        <h3 className="font-semibold">Keep dialogs and menus in scope</h3>
        <p>
          A popup mounted on the document body can fall outside a themed section. Place its portal
          container inside the same provider and skin as its trigger. See the{" "}
          <a href={`${repository}/blob/main/README.md#wrap-the-app-in-fluentprovider`}>React and portal setup</a>.
        </p>
        <details onToggle={(event) => setShowExample(event.currentTarget.open)}>
          <summary className="font-medium">Try a nested palette and dialog</summary>
          <p className="my-3">
            Choose Fluent Design, open the dialog and select Change accent. The buttons inside this
            example switch between purple and green while the header keeps its own accent.
          </p>
          {showExample && (
            <Suspense fallback={<ProviderSkeleton />}>
              <ProviderExample mode={mode} />
            </Suspense>
          )}
        </details>
      </section>
    </article>
  );
}
