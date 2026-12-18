import "./section.css";
import { useId, useState, version } from "react";
import { createRoot } from "react-dom/client";
import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section";
import { webDarkTheme, webLightTheme } from "@fluentui/react-components";
import { ButtonGroup } from "@/components/ui/button-group";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

const id = document.querySelector<HTMLElement>("[data-mount]")!.id;
const prefix = "part-" + id + "-";
const root = createRoot(document.getElementById(id)!, { identifierPrefix: prefix });

function Part() {
  const [dark, setDark] = useState(id === "a");
  const theme = {
    ...(dark ? webDarkTheme : webLightTheme),
    colorBrandBackground: id === "a" ? "#ab3456" : "#456789",
    spacingHorizontalM: id === "a" ? "15px" : "9px",
    spacingVerticalM: id === "a" ? "9px" : "15px",
  };
  Object.assign(window, { ["flip" + id]: () => setDark(value => !value), version });
  const sample = (
    <div className="probe flex w-32 md:h-12 p-4 bg-primary fluent-type-body-1 [--probe-mode:light] dark:[--probe-mode:dark] rtl:[--probe-rtl:yes] ltr:[--probe-ltr:yes]">
      <div className="space-x-3 space-y-3 rtl:space-x-reverse dark:space-y-reverse">
        <span>One</span><span>Two</span>
      </div>
    </div>
  );
  return (
    <FluentSectionProvider theme={theme} dir={dark ? "rtl" : "ltr"} idPrefix={prefix}>
      <Button id={useId()}>Save changes</Button>
      <Spinner />
      <ButtonGroup><Button>One</Button><Button>Two</Button></ButtonGroup>
      {sample}
      <Popover>
        <PopoverTrigger id={"trigger" + id}>Details</PopoverTrigger>
        <PopoverContent id={"popup" + id} aria-label="Details">{sample}</PopoverContent>
      </Popover>
      {id === "a" && (
        <div id="nested" className="space-x-3 space-y-3">
          <FluentSectionProvider theme={webLightTheme} dir="ltr">
            {sample}
            <ButtonGroup><Button>One</Button><Button>Two</Button></ButtonGroup>
          </FluentSectionProvider>
          <span>Sibling</span>
        </div>
      )}
    </FluentSectionProvider>
  );
}

Object.assign(window, { ["dispose" + id]: () => root.unmount() });
root.render(<Part />);
