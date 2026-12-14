import type { ReactNode } from "react";
import { DirectionProvider } from "@/components/ui/direction";
import { PortalBoundary } from "@/PortalBoundary";
import { LanguageProvider, LanguageSelector, useTranslation } from "./documented/language-selector";

const directions = {
  en: { dir: "ltr", values: {} },
  ar: { dir: "rtl", values: {} },
  he: { dir: "rtl", values: {} },
} as const;

function RtlPreview({ children }: { children: ReactNode }) {
  const { dir, language, setLanguage } = useTranslation(directions);
  return (
    <div className="grid gap-4">
      <LanguageSelector value={language} onValueChange={setLanguage} />
      <DirectionProvider direction={dir}>
        <div dir={dir} lang={language}><PortalBoundary>{children}</PortalBoundary></div>
      </DirectionProvider>
    </div>
  );
}

export function DocumentedRtl({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <RtlPreview>{children}</RtlPreview>
    </LanguageProvider>
  );
}
