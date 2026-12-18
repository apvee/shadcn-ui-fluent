import { useState } from "react";
import { createRoot } from "react-dom/client";
import { teamsDarkTheme, webLightTheme } from "@fluentui/react-components";
import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import "./index.css";

const root = createRoot(document.getElementById("app")!);
function App() {
  const [dark, setDark] = useState(false);
  return (
    <FluentSectionProvider theme={dark ? teamsDarkTheme : webLightTheme} idPrefix="app-">
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Settings">
          <input aria-label="Note" />
          <button onClick={() => setDark(!dark)}>Switch</button>
        </PopoverContent>
      </Popover>
      <button onClick={() => root.unmount()}>Dispose</button>
    </FluentSectionProvider>
  );
}

root.render(<App />);
