import { FluentProvider, webDarkTheme, webLightTheme } from "@fluentui/react-components";

export default function TypographyProviderSample({ mode }: { mode: "light" | "dark" }) {
  const theme = mode === "dark" ? webDarkTheme : webLightTheme;
  return (
    <div className="mt-3 space-y-2">
      <p>The provider sets fontSizeBase300 to 18px. In Fluent Design the second body-1 sample reads this token. In Nova the role is inactive, but the provider still sets its own base font.</p>
      <p className="fluent-type-body-1">Outside the provider</p>
      <FluentProvider theme={{ ...theme, fontSizeBase300: "18px" }}>
        <p className="fluent-type-body-1">Inside the provider</p>
      </FluentProvider>
    </div>
  );
}
