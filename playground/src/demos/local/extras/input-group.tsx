import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { CopyIcon } from "lucide-react";
import { Example, ExampleWrapper } from "@/demos/example";

export default function InputGroupVariants() {
  return (
    <ExampleWrapper>
      <Example title="Button sizes">
        {(["xs", "sm", "icon-xs", "icon-sm"] as const).map((size) => (
          <InputGroup key={size}>
            <InputGroupInput readOnly value={size} aria-label={`Input group with a ${size} button`} />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size={size} aria-label={`Copy ${size}`}
                onClick={() => void navigator.clipboard.writeText(size)}>
                <CopyIcon />{size.startsWith("icon") ? null : "Copy"}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        ))}
      </Example>
    </ExampleWrapper>
  );
}
