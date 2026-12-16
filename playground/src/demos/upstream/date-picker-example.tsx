// Imported from the pinned shadcn Base UI documentation.
import { Example, ExampleWrapper } from "@/demos/example";
import { DocumentedRtl } from "@/demos/DocumentedRtl";
import { DatePickerDemo as Preview1 } from "@/demos/documented/date-picker-demo";
import { DatePickerSimple as Preview2 } from "@/demos/documented/date-picker-basic";
import { DatePickerWithRange as Preview3 } from "@/demos/documented/date-picker-range";
import { DatePickerSimple as Preview4 } from "@/demos/documented/date-picker-dob";
import { DatePickerInput as Preview5 } from "@/demos/documented/date-picker-input";
import { DatePickerTime as Preview6 } from "@/demos/documented/date-picker-time";
import { DatePickerNaturalLanguage as Preview7 } from "@/demos/local/documented/date-picker-natural-language";
import { DatePickerRtl as Preview8 } from "@/demos/documented/date-picker-rtl";

export default function DocumentedExamples() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example title="Demo" source="documented/date-picker-demo.tsx">
        <Preview1 />
      </Example>
      <Example title="Basic" source="documented/date-picker-basic.tsx">
        <Preview2 />
      </Example>
      <Example title="Range" source="documented/date-picker-range.tsx">
        <Preview3 />
      </Example>
      <Example title="Dob" source="documented/date-picker-dob.tsx">
        <Preview4 />
      </Example>
      <Example title="Input" source="documented/date-picker-input.tsx">
        <Preview5 />
      </Example>
      <Example title="Time" source="documented/date-picker-time.tsx">
        <Preview6 />
      </Example>
      <Example title="Natural Language" source="local/documented/date-picker-natural-language.tsx">
        <Preview7 />
      </Example>
      <Example title="RTL" source="documented/date-picker-rtl.tsx">
        <DocumentedRtl><Preview8 /></DocumentedRtl>
      </Example>
    </ExampleWrapper>
  );
}
