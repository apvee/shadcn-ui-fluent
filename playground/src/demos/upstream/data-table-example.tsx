// Imported from the pinned shadcn Base UI documentation.
import { Example, ExampleWrapper } from "@/demos/example";
import { DocumentedRtl } from "@/demos/DocumentedRtl";
import { DataTableDemo as Preview1 } from "@/demos/local/documented/data-table-demo";
import { DataTableRtl as Preview2 } from "@/demos/local/documented/data-table-rtl";

export default function DocumentedExamples() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example title="Demo" source="local/documented/data-table-demo.tsx">
        <Preview1 />
      </Example>
      <Example title="RTL" source="local/documented/data-table-rtl.tsx" className="[&>div]:grid-cols-1">
        <DocumentedRtl><Preview2 /></DocumentedRtl>
      </Example>
    </ExampleWrapper>
  );
}
