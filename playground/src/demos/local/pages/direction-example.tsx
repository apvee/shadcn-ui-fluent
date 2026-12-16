import { DirectionProvider } from "@/components/ui/direction";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { SearchIcon } from "lucide-react";
import { Example, ExampleWrapper } from "@/demos/example";

export default function DirectionExample() {
  return (
    <ExampleWrapper>
      <Example title="LTR">
        <SearchField direction="ltr" />
      </Example>
      <Example title="RTL">
        <SearchField direction="rtl" />
      </Example>
    </ExampleWrapper>
  );
}

function SearchField({ direction }: { direction: "ltr" | "rtl" }) {
  return (
    <DirectionProvider direction={direction}>
      <div dir={direction}>
        <InputGroup>
          <InputGroupInput aria-label="Search" placeholder={direction === "ltr" ? "Search" : "بحث"} />
          <InputGroupAddon><SearchIcon /></InputGroupAddon>
        </InputGroup>
      </div>
    </DirectionProvider>
  );
}
