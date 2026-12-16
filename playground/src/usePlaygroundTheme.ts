import { useEffect, useState } from "react";
import { galleryAccent } from "./demos/preview/gallery-accents";

type Skin = "nova" | "fluent";
type Mode = "light" | "dark";
const skinKey = "shadcn-ui-fluent-skin";
const modeKey = "shadcn-ui-fluent-mode";
const accentKey = "shadcn-ui-fluent-gallery-accent";

export function usePlaygroundTheme(sidebarPreview: string | null) {
  const [skin, setSkin] = useState<Skin>(() =>
    sidebarPreview && localStorage.getItem(skinKey) === "nova" ? "nova" : "fluent"
  );
  const [mode, setMode] = useState<Mode>(() => localStorage.getItem(modeKey) === "dark" ? "dark" : "light");
  const [accent, setAccent] = useState(() => galleryAccent(localStorage.getItem(accentKey)));
  const activeAccent = skin === "fluent" ? accent : undefined;

  useEffect(() => {
    if (sidebarPreview) {
      // Each embedded example has its own viewport and keyboard shortcuts.
      const syncTheme = (event: StorageEvent) => {
        if (event.key === skinKey) setSkin(event.newValue === "nova" ? "nova" : "fluent");
        if (event.key === modeKey) setMode(event.newValue === "dark" ? "dark" : "light");
        if (event.key === accentKey) setAccent(galleryAccent(event.newValue));
      };
      window.addEventListener("storage", syncTheme);
      return () => window.removeEventListener("storage", syncTheme);
    }
    localStorage.setItem(skinKey, skin);
    localStorage.setItem(modeKey, mode);
    localStorage.setItem(accentKey, accent);
  }, [skin, mode, accent, sidebarPreview]);

  useEffect(() => {
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  return { skin, setSkin, mode, setMode, activeAccent, setAccent };
}

export type PlaygroundTheme = ReturnType<typeof usePlaygroundTheme>;
