import { webLightTheme } from "@fluentui/react-components";
import type { FluentDocumentProviderProps, FluentSectionProviderProps } from "../src/index.js";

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
