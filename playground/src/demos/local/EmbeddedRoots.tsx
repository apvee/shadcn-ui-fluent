import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section";
import { teamsHighContrastTheme, teamsLightTheme } from "@fluentui/react-components";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const previews = [
  { id: "teams", label: "Teams", theme: teamsLightTheme, mode: undefined },
  { id: "contrast", label: "High contrast", theme: teamsHighContrastTheme, mode: "dark" },
] as const;

// Simulate two independent client web parts sharing the host React installation.
export default function EmbeddedRoots() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const roots = previews.map(({ id, label, theme, mode }) => {
      const container = host.current!.appendChild(document.createElement("div"));
      const root = createRoot(container, { identifierPrefix: `react-${id}-` });
      root.render(
        <FluentSectionProvider theme={theme} mode={mode} idPrefix={`preview-${id}-`} className="p-3">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button />}>{label} options</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuGroup>
                <DropdownMenuItem>Profile</DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </FluentSectionProvider>,
      );
      return { root, container };
    });
    // Finish the parent commit before unmounting a separate React root.
    return () => queueMicrotask(() => {
      for (const { root, container } of roots) {
        root.unmount();
        container.remove();
      }
    });
  }, []);
  return <div ref={host} className="my-3 flex flex-wrap gap-3" />;
}
