import { Popover } from "@base-ui/react/popover";
import { useState, type ReactNode } from "react";

/**
 * A public Base UI portal establishes a parent portal node for the unchanged
 * shadcn wrappers. Its destination is a DOM element inside the active theme.
 */
export function PortalBoundary({ children }: { children: ReactNode }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setContainer} className="playground-portal-boundary">
      <Popover.Root open={false}>
        <Popover.Portal container={container} keepMounted>
          {children}
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
