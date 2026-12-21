import { useLayoutEffect } from "react";
import { useThemeClassName } from "@fluentui/react-components";
import type { PlaygroundTheme } from "./usePlaygroundTheme";

// Keep the existing provider mounted so the catalog retains edits across skin switches.
// Body portals share its theme class only while Fluent is active.
export function CatalogDocument({ mode, fluent }: { mode: PlaygroundTheme["mode"]; fluent: boolean }) {
  const themeClass = useThemeClassName();
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previousDark = root.classList.contains("dark");
    root.classList.toggle("dark", mode === "dark");
    if (fluent) root.classList.add("fluent", themeClass);
    return () => {
      if (fluent) root.classList.remove("fluent", themeClass);
      root.classList.toggle("dark", previousDark);
    };
  }, [fluent, mode, themeClass]);
  return null;
}
