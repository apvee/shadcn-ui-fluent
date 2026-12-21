"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { FluentProvider, useFluent, useIsomorphicLayoutEffect, useThemeClassName } from "@fluentui/react-components";
import { useMemo } from "react";
import { SHADCN_FLUENT_RADIUS_TOKENS } from "./radius-tokens";
import { type ProviderProps, resolveThemeMode } from "./theme-mode";

export type FluentDocumentProviderProps = ProviderProps;

// Body portals inherit the active theme from html. Only one owner may control a document.
function DocumentTheme({ dark }: { dark: boolean }) {
  const { dir, targetDocument } = useFluent();
  const themeClass = useThemeClassName();
  useIsomorphicLayoutEffect(() => {
    const root = targetDocument?.documentElement;
    if (!root) return;

    const previousDir = root.getAttribute("dir");
    const previousDark = root.classList.contains("dark");
    const added = ["fluent", themeClass].filter(name => !root.classList.contains(name));
    root.classList.add(...added);
    root.classList.toggle("dark", dark);
    root.dir = dir;
    return () => {
      root.classList.remove(...added);
      root.classList.toggle("dark", previousDark);
      if (previousDir === null) root.removeAttribute("dir");
      else root.setAttribute("dir", previousDir);
    };
  }, [targetDocument, themeClass, dark, dir]);
  return null;
}

/** Owns the entire document. Set the same initial direction on html during SSR. */
export function FluentDocumentProvider({ children, theme, mode, dir, className }: FluentDocumentProviderProps) {
  const inherited = useFluent();
  const direction = dir ?? inherited.dir;
  const dark = resolveThemeMode(theme, mode) === "dark";
  const providerTheme = useMemo(() => ({ ...theme, ...SHADCN_FLUENT_RADIUS_TOKENS }), [theme]);
  const scope = ["fluent", dark && "dark", className].filter(Boolean).join(" ");
  return (
    <FluentProvider theme={providerTheme} dir={direction} className={scope} applyStylesToPortals={false}>
      <DocumentTheme dark={dark} />
      <DirectionProvider direction={direction}>{children}</DirectionProvider>
    </FluentProvider>
  );
}
