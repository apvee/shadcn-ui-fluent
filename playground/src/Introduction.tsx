import { lazy, Suspense, useState } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import { FluentUtilitiesGuide } from "./FluentUtilitiesGuide";
import { InteractionGuide } from "./InteractionGuide";
import { RestoreFragment } from "./PageNavigation";
import type { Navigate } from "./navigation";
import { ProviderSkeleton } from "./LoadingSkeletons";

const EmbeddedRoots = lazy(() => import("./demos/local/EmbeddedRoots"));
const ProviderExample = lazy(() => import("./ProviderExample"));

type IntroductionProps = {
  mode: "light" | "dark";
  repository: string;
  navigate: Navigate;
};

export function Introduction({ repository, navigate, mode }: IntroductionProps) {
  const [showRoots, setShowRoots] = useState(false);
  const [showExample, setShowExample] = useState(false);
  return (
    <article className="playground-introduction">
      <p className="text-lg leading-relaxed">
        Explore Fluent Design on the shadcn/ui Base Nova components you already use.
        The theme changes their appearance while keeping the same markup, props and keyboard behavior.
      </p>

      <InteractionGuide navigate={navigate} />
      <RestoreFragment />

      <section>
        <h2>What changes with Fluent</h2>
        <p>
          Base Nova chooses the layout classes. In browsers with CSS length division, numeric padding, margins
          and gaps at the <a href={`${repository}/blob/main/README.md#spacing-and-motion`}>ten mapped steps</a> follow
          the horizontal and vertical Fluent tokens. Tailwind still sets control and icon sizes.
          Fluent tokens set colors, typography, shadows and corner radii, including the colors you see when you hover over or press a button.
          Both providers share the same radius settings. Explore the <a href="?component=typography" onClick={event => navigate(event, { view: "component", name: "typography" })}>17 optional text roles</a> in Typography.
        </p>
      </section>

      <section>
        <h2>Use the theme in your app</h2>
        <p>
          Follow the <a href={`${repository}/blob/main/README.md#install-into-an-existing-base-nova-app`}>installation guide<ArrowUpRightIcon aria-hidden="true" className="inline size-4" /></a>,
          then wrap the app in <code>FluentDocumentProvider</code>. It uses Microsoft’s
          <code> FluentProvider</code> and shares the active palette with overlays mounted on the document body.
          The catalog and sidebar frames reuse an existing Microsoft provider so switching skins preserves your edits.
        </p>
        <pre><code>{`import { FluentDocumentProvider } from "@apvee/shadcn-ui-fluent/document"
import { webDarkTheme, webLightTheme } from "@fluentui/react-components"

<FluentDocumentProvider theme={isDark ? webDarkTheme : webLightTheme}>
  <App />
</FluentDocumentProvider>`}</code></pre>
        <p>
          Pass a complete theme. The provider infers the mode from the background.
          Set <code>mode="dark"</code> or <code>mode="light"</code> when using dynamic or transparent colors.
          A dark ancestor still activates Tailwind dark variants inside a light section.
        </p>
        <p>
          Keep your Base Nova <code>components.json</code>. Tailwind utilities such as
          <code> bg-primary</code> use the current theme. External CSS can read the same color
          through <code>var(--color-primary)</code>. Keep independent Nova content outside Fluent scope.
        </p>
      </section>

      <section>
        <h2>Find the right prop</h2>
        <p>
          Open a component and follow <strong>API Reference</strong> to search its parts by prop name.
          Each part lists its own options alongside properties inherited from React or its underlying library.
          Look for <strong>Fluent extensions</strong> to see which classes change its appearance.
          For example, <code>{'<Card className="fluent-card-outline">'}</code> adds a stroke in Fluent mode.
        </p>
      </section>

      <FluentUtilitiesGuide />

      <section>
        <h2>Share a palette with FluentProvider</h2>
        <p>
          If your app already uses Fluent UI React, keep that provider. Spread
          <code> SHADCN_FLUENT_RADIUS_TOKENS</code> last into its theme to match the catalog. Apply the
          <code> fluent</code> class to its root and synchronize <code>dark</code> with the palette.
          For portals outside the root, share the provider’s theme class with the portal destination.
          See the <a href={`${repository}/blob/main/README.md#wrap-the-app-in-fluentprovider`}>React and portal setup</a>.
        </p>
        <p>
          A nested provider updates the palette for its descendants automatically. If you set native Fluent
          variables on a descendant, add <code>data-token-boundary</code> there to recompute semantic colors.
        </p>
        <h3 className="font-semibold">Keep dialogs and menus in scope</h3>
        <p>
          Use <code>FluentSectionProvider</code> for a client-side section with its own theme and overlay destination.
          Keep server-rendered page content under the document provider.
        </p>
        <pre><code>{`import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section"

<FluentSectionProvider theme={customTheme} dir={rtl ? "rtl" : "ltr"}>
  <ProjectDialog />
</FluentSectionProvider>`}</code></pre>
        <details onToggle={(event) => setShowExample(event.currentTarget.open)}>
          <summary className="font-medium">Try a nested palette and dialog</summary>
          <p className="my-3">
            Open the dialog and select Change accent or Switch direction. The note stays in place
            while the section updates independently of the header.
          </p>
          {showExample && (
            <Suspense fallback={<ProviderSkeleton />}>
              <ProviderExample mode={mode} />
            </Suspense>
          )}
        </details>
        <details onToggle={event => setShowRoots(event.currentTarget.open)}>
          <summary className="font-medium">Compare two independent roots</summary>
          <p className="my-3">
            These simulated web parts share React and use separate React and Fluent ID prefixes.
            Teams uses automatic mode. Teams High Contrast sets dark mode explicitly.
            Open each menu to compare its theme with the surrounding page.
          </p>
          {showRoots && <Suspense fallback={<ProviderSkeleton />}><EmbeddedRoots /></Suspense>}
        </details>
      </section>
    </article>
  );
}
