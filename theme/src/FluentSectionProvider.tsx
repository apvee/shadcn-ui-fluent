"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Popover } from "@base-ui/react/popover";
import { FluentProvider, IdPrefixProvider, useFluent, useThemeClassName } from "@fluentui/react-components";
import { useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SHADCN_FLUENT_RADIUS_TOKENS } from "./radius-tokens";
import { type ProviderProps, resolveThemeMode } from "./theme-mode";

export interface FluentSectionProviderProps extends ProviderProps {
  /** Stable, CSS-safe Fluent prefix. Configure React's identifierPrefix separately on the root. */
  idPrefix?: string;
}

interface SectionPortalsProps {
  host: HTMLElement;
  scope: string;
  children: ReactNode;
}

// Base UI 1.9 routes nested portals through a parent portal. Keep ordinary controls
// in the provider so that focus leaving the overlay cannot remove their tab stops.
function SectionPortals({ host, scope, children }: SectionPortalsProps) {
  const { dir } = useFluent();
  const themeClass = useThemeClassName();
  return (
    <Popover.Root open={false}>
      <Popover.Portal
        keepMounted
        container={host.ownerDocument.body}
        className={`${themeClass} ${scope}`}
        data-apvee-section=""
        dir={dir}
      >
        {createPortal(children, host)}
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Renders client-side content and a dedicated overlay destination without theming the document. */
export function FluentSectionProvider({ children, theme, mode, dir, className, idPrefix }: FluentSectionProviderProps) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const inherited = useFluent();
  const direction = dir ?? inherited.dir;
  const scope = resolveThemeMode(theme, mode) === "dark" ? "fluent dark" : "fluent";
  const providerTheme = useMemo(() => ({ ...theme, ...SHADCN_FLUENT_RADIUS_TOKENS }), [theme]);
  const provider = (
    <FluentProvider
      ref={setHost}
      theme={providerTheme}
      dir={direction}
      className={[scope, className].filter(Boolean).join(" ")}
      data-apvee-section=""
      applyStylesToPortals={false}
    >
      <DirectionProvider direction={direction}>
        {host && <SectionPortals host={host} scope={scope}>{children}</SectionPortals>}
      </DirectionProvider>
    </FluentProvider>
  );
  return idPrefix === undefined ? provider : <IdPrefixProvider value={idPrefix}>{provider}</IdPrefixProvider>;
}
