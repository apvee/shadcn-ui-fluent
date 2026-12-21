import { lazy, useState } from "react";
import { AsyncSection } from "../components/AsyncSection";
import { ArrowUpRightIcon } from "lucide-react";
import { InteractionGuide } from "./InteractionGuide";
import { RestoreFragment } from "../catalog/PageNavigation";
import type { Navigate } from "../catalog/navigation";
import { ProviderSkeleton } from "../components/LoadingSkeletons";

const TranscriptExample = lazy(() => import("./TranscriptExample"));
const EmbeddedRoots = lazy(() => import("../demos/local/EmbeddedRoots"));
const ProviderExample = lazy(() => import("./ProviderExample"));

type IntroductionProps = {
  mode: "light" | "dark";
  repository: string;
  navigate: Navigate;
};

export function Introduction({ repository, navigate, mode }: IntroductionProps) {
  const [showTranscript, setShowTranscript] = useState(false);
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
          Base Nova controls keep their layout classes. The active Microsoft theme supplies colors,
          typography, shadows and corner radii. Change the accent above to see how buttons and
          links respond, or compare the <a href="?component=typography" onClick={event => navigate(event, { view: "component", name: "typography" })}>Typography examples</a> in both skins.
        </p>
      </section>

      <section>
        <h2>Use the theme in your app</h2>
        <p>
          In the repository root, run <code>pnpm install --frozen-lockfile</code> and then <code>pnpm build:registry</code>.
          In your Base Nova app, run this command from the folder containing <code>components.json</code>.
          Replace the example path with the absolute path to the file you built.
        </p>
        <pre><code>pnpm dlx shadcn@4.24.1 add /absolute/path/to/checkout/dist/registry/fluent.json</code></pre>
        <p>
          This installs both providers and updates the stylesheet configured in <code>components.json</code>.
          Once this version is on the default branch, you can use <code>pnpm dlx shadcn@4.24.1 add apvee/shadcn-ui-fluent/fluent</code>.
          See the <a href={`${repository}/blob/main/README.md#install-into-an-existing-base-nova-app`}>installation guide<ArrowUpRightIcon aria-hidden="true" className="inline size-4" /></a> for setup details.
        </p>
        <p>
          Wrap the app in <code>FluentDocumentProvider</code>. It uses Microsoft’s
          <code> FluentProvider</code> and shares the active palette with overlays mounted on the document body.
          The catalog and sidebar frames reuse an existing Microsoft provider so switching skins preserves your edits.
        </p>
        <pre><code>{`import { FluentDocumentProvider } from "@/components/fluent/FluentDocumentProvider"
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
          Tailwind utilities such as <code>bg-primary</code> use the current theme.
          External CSS can read the same color through <code>var(--primary)</code>.
          Keep independent Nova content outside Fluent scope.
        </p>
      </section>

      <section>
        <h2>Find the right prop</h2>
        <p>
          Open a component and follow <strong>API Reference</strong> to search its parts by prop name.
          Each part lists its own options alongside properties inherited from React or its underlying library.
          Use <code>className</code> to customize a control.
          For example, <code>{'<Card className="border shadow-none ring-0">'}</code> replaces the shadow and ring with a border.
        </p>
      </section>

      <section>
        <h2>Share a palette with FluentProvider</h2>
        <p>
          If your app already uses Fluent UI React, keep that provider. Spread
          <code> SHADCN_FLUENT_RADIUS_TOKENS</code> from <code>@/components/fluent/radius-tokens</code> last into its theme to match the catalog. Apply the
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
        <pre><code>{`import { FluentSectionProvider } from "@/components/fluent/FluentSectionProvider"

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
            <AsyncSection fallback={<ProviderSkeleton />}>
              <ProviderExample mode={mode} />
            </AsyncSection>
          )}
        </details>
        <details onToggle={event => setShowRoots(event.currentTarget.open)}>
          <summary className="font-medium">Compare two independent roots</summary>
          <p className="my-3">
            These simulated web parts share React and use separate React and Fluent ID prefixes.
            Teams uses automatic mode. Teams High Contrast sets dark mode explicitly.
            Open each menu to compare its theme with the surrounding page.
          </p>
          {showRoots && <AsyncSection fallback={<ProviderSkeleton />}><EmbeddedRoots /></AsyncSection>}
        </details>
        <details onToggle={event => setShowTranscript(event.currentTarget.open)}>
          <summary className="font-medium">Try the transcript outline</summary>
          {showTranscript && <AsyncSection fallback={<ProviderSkeleton />}><TranscriptExample /></AsyncSection>}
        </details>
      </section>
    </article>
  );
}
