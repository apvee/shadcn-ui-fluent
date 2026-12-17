import { lazy, Suspense, useState } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import { FluentUtilitiesGuide } from "./FluentUtilitiesGuide";
import { InteractionGuide } from "./InteractionGuide";
import { RestoreFragment } from "./PageNavigation";
import type { Navigate } from "./navigation";
import { ProviderSkeleton } from "./LoadingSkeletons";

const ProviderExample = lazy(() => import("./ProviderExample"));

type IntroductionProps = {
  mode: "light" | "dark";
  repository: string;
  navigate: Navigate;
};

export function Introduction({ repository, navigate, mode }: IntroductionProps) {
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
          Base Nova keeps the layout and spacing familiar. Fluent Design tokens set colors,
          typography, corner radii and shadows. Microsoft Copilot inspired the softer shapes of controls
          and panels. Explore the <a href="?component=typography" onClick={event => navigate(event, { view: "component", name: "typography" })}>17 optional text roles</a> in Typography. A few targeted CSS rules refine details like hover and pressed states.
          The goal is a visual balance between Nova and Fluent, without aiming for a pixel-perfect match.
        </p>
      </section>

      <section>
        <h2>Use the theme in your app</h2>
        <p>
          Follow the <a href={`${repository}/blob/main/README.md#install-into-an-existing-base-nova-app`}>installation guide<ArrowUpRightIcon aria-hidden="true" className="inline size-4" /></a>,
          then add <code>fluent</code> to the document root. For a section, include <code>font-sans</code> so
          its controls use the local Fluent font.
          Add the <code>dark</code> class to the same element for dark mode. Remove only <code>fluent</code> to return to Nova in the same mode.
        </p>
        <pre><code>{`<section className="fluent font-sans">
  <Button>Continue</Button>
</section>`}</code></pre>
        <p>
          Keep independent previews as siblings under a neutral parent. Use no theme classes for Nova light,
          <code> dark</code> for Nova dark, <code>fluent</code> for Fluent light and <code>fluent dark</code> for Fluent dark.
          A nested section inherits Fluent. A dark ancestor still activates Tailwind dark variants even inside a light section.
          Each separate document or shadow root needs its own CSS, scope and portal destination.
        </p>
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
          Look for <strong>Fluent extensions</strong> to see which classes change its appearance.
          For example, <code>{'<Card className="fluent-card-outline">'}</code> adds a stroke in Fluent mode.
        </p>
      </section>

      <FluentUtilitiesGuide />

      <section>
        <h2>Share a palette with FluentProvider</h2>
        <p>
          The light and dark web palettes work with CSS alone. If your app already uses Fluent UI React,
          wrap the interface in <code>FluentProvider</code> to share its tokens. Keep the provider theme
          and the <code>dark</code> class in sync.
        </p>
        <pre><code>{`import { FluentProvider, webDarkTheme, webLightTheme } from "@fluentui/react-components"

<FluentProvider theme={isDark ? webDarkTheme : webLightTheme}>
  <div className={isDark ? "fluent dark" : "fluent"}>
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
          container inside the same provider and themed section as its trigger. See the{" "}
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
