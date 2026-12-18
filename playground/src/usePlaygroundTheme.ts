import { useEffect, useLayoutEffect, useState } from "react";
import { useThemeClassName } from "@fluentui/react-components";
import { galleryAccent } from "./demos/preview/gallery-accents";

type Skin = "nova" | "fluent";
type Mode = "light" | "dark";
const skinKey = "shadcn-ui-fluent-skin";
const modeKey = "shadcn-ui-fluent-mode";
const accentKey = "shadcn-ui-fluent-gallery-accent";

function preference(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function usePlaygroundTheme(sidebarPreview: string | null) {
  const [direction, setDirection] = useState(documentDirection);
  useLayoutEffect(() => {
    const observer = new MutationObserver(() => setDirection(documentDirection()));
    observer.observe(document.documentElement, { attributeFilter: ["dir"] });
    return () => observer.disconnect();
  }, []);
  const host = sidebarPreview ? window.frameElement?.closest(".playground") : null;
  const [skin, setSkin] = useState<Skin>(() =>
    host ? (host.classList.contains("fluent") ? "fluent" : "nova")
      : sidebarPreview && preference(skinKey) === "nova" ? "nova" : "fluent"
  );
  const [mode, setMode] = useState<Mode>(() =>
    (host ? host.classList.contains("dark") : preference(modeKey) === "dark") ? "dark" : "light"
  );
  const [accent, setAccent] = useState(() =>
    galleryAccent(host ? host.getAttribute("data-gallery-accent") : preference(accentKey))
  );
  const activeAccent = skin === "fluent" ? accent : undefined;

  useEffect(() => {
    if (host) {
      // Embedded previews follow only their own catalog, even across multiple tabs.
      const syncHost = () => {
        setSkin(host.classList.contains("fluent") ? "fluent" : "nova");
        setMode(host.classList.contains("dark") ? "dark" : "light");
        setAccent(galleryAccent(host.getAttribute("data-gallery-accent")));
      };
      const observer = new MutationObserver(syncHost);
      observer.observe(host, { attributeFilter: ["class", "data-gallery-accent"] });
      syncHost();
      return () => observer.disconnect();
    }
    if (sidebarPreview) {
      // Standalone previews keep following the last saved preferences.
      const syncTheme = (event: StorageEvent) => {
        if (event.key === skinKey) setSkin(event.newValue === "nova" ? "nova" : "fluent");
        if (event.key === modeKey) setMode(event.newValue === "dark" ? "dark" : "light");
        if (event.key === accentKey) setAccent(galleryAccent(event.newValue));
      };
      window.addEventListener("storage", syncTheme);
      return () => window.removeEventListener("storage", syncTheme);
    }
  }, [host, sidebarPreview]);

  useEffect(() => {
    if (sidebarPreview) return;
    try {
      localStorage.setItem(skinKey, skin);
      localStorage.setItem(modeKey, mode);
      localStorage.setItem(accentKey, accent);
    } catch {
      // React state still holds the current choices when storage is unavailable.
    }
  }, [skin, mode, accent, sidebarPreview]);

  return { skin, setSkin, mode, setMode, activeAccent, setAccent, direction };
}

function documentDirection(): "ltr" | "rtl" {
  return document.documentElement.dir === "rtl" ? "rtl" : "ltr";
}

export type PlaygroundTheme = ReturnType<typeof usePlaygroundTheme>;

// Keep the existing provider mounted so the catalog retains edits across skin switches.
// Body portals share its theme class only while Fluent is active.
export function CatalogDocument({ mode, fluent = false }: { mode: Mode; fluent?: boolean }) {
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
