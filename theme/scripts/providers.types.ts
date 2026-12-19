import { type Theme, webLightTheme } from "@fluentui/react-components";
import type { ComponentProps, ReactNode } from "react";
import type {
  FluentDocumentProvider, FluentDocumentProviderProps,
  FluentSectionProvider, FluentSectionProviderProps, SHADCN_FLUENT_RADIUS_TOKENS,
} from "../src/index.js";

type DocumentProps = {
  children: ReactNode;
  theme: Theme;
  mode?: "light" | "dark";
  dir?: "ltr" | "rtl";
  className?: string;
};
type SectionProps = DocumentProps & { idPrefix?: string };
type Radii = { borderRadiusLarge: "6px"; borderRadiusXLarge: "8px"; borderRadius2XLarge: "12px" };

// Check the key sets as well as assignability so optional props cannot drift silently.
type Same<A, B> = [A, keyof A] extends [B, keyof B] ? [B, keyof B] extends [A, keyof A] ? true : false : false;
type Assert<T extends true> = T;
type DocumentAPI = Assert<Same<FluentDocumentProviderProps, DocumentProps>>;
type DocumentComponent = Assert<Same<ComponentProps<typeof FluentDocumentProvider>, DocumentProps>>;
type SectionAPI = Assert<Same<FluentSectionProviderProps, SectionProps>>;
type SectionComponent = Assert<Same<ComponentProps<typeof FluentSectionProvider>, SectionProps>>;
type RadiusAPI = Assert<Same<typeof SHADCN_FLUENT_RADIUS_TOKENS, Radii>>;

const required = { theme: webLightTheme, children: "Save" };
const section = { ...required, idPrefix: "sales-" } satisfies FluentSectionProviderProps;
const documentProps = { ...required, mode: "dark", dir: "rtl", className: "app" } satisfies FluentDocumentProviderProps;

// @ts-expect-error Only a Section may supply a Fluent ID prefix.
const badPrefix: FluentDocumentProviderProps = { ...required, idPrefix: "sales-" };
// @ts-expect-error A document requires a complete theme.
const missingDocumentTheme: FluentDocumentProviderProps = { children: "Save" };
// @ts-expect-error A section requires a complete theme.
const missingSectionTheme: FluentSectionProviderProps = { children: "Save" };
// @ts-expect-error A partial override must be merged with a complete theme.
const badTheme: FluentSectionProviderProps = { children: "Save", theme: { colorBrandBackground: "#0078d4" } };
