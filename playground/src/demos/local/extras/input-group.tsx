import { useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { CopyIcon } from "lucide-react";
import { Example, ExampleWrapper } from "@/demos/example";

export default function InputGroupVariants() {
  const [status, setStatus] = useState("");

  async function copy(size: string) {
    try {
      await navigator.clipboard.writeText(size);
      setStatus(`Copied ${size}`);
    } catch {
      setStatus(`Unable to copy ${size}`);
    }
  }

  return (
    <ExampleWrapper>
      <Example title="Button sizes">
        {(["xs", "sm", "icon-xs", "icon-sm"] as const).map((size) => (
          <InputGroup key={size}>
            <InputGroupInput readOnly value={size} aria-label={`Input group with a ${size} button`} />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size={size} aria-label={`Copy ${size}`}
                onClick={() => void copy(size)}>
                <CopyIcon />{size.startsWith("icon") ? null : "Copy"}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        ))}
        <span role="status" className="text-sm text-muted-foreground empty:hidden">{status}</span>
      </Example>
    </ExampleWrapper>
  );
}
