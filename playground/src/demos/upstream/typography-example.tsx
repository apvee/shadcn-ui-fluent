// Imported from the pinned shadcn Base UI documentation.
import { Example, ExampleWrapper } from "@/demos/example";
import { DocumentedRtl } from "@/demos/DocumentedRtl";
import { TypographyDemo as Preview1 } from "@/demos/local/documented/typography-demo";
import { TypographyH1 as Preview2 } from "@/demos/documented/typography-h1";
import { TypographyH2 as Preview3 } from "@/demos/local/documented/typography-h2";
import { TypographyH3 as Preview4 } from "@/demos/documented/typography-h3";
import { TypographyH4 as Preview5 } from "@/demos/documented/typography-h4";
import { TypographyP as Preview6 } from "@/demos/documented/typography-p";
import { TypographyBlockquote as Preview7 } from "@/demos/documented/typography-blockquote";
import { TypographyTable as Preview8 } from "@/demos/documented/typography-table";
import { TypographyList as Preview9 } from "@/demos/documented/typography-list";
import { TypographyInlineCode as Preview10 } from "@/demos/documented/typography-inline-code";
import { TypographyLead as Preview11 } from "@/demos/documented/typography-lead";
import { TypographyLarge as Preview12 } from "@/demos/documented/typography-large";
import { TypographySmall as Preview13 } from "@/demos/documented/typography-small";
import { TypographyMuted as Preview14 } from "@/demos/documented/typography-muted";
import { TypographyRtl as Preview15 } from "@/demos/local/documented/typography-rtl";

export default function DocumentedExamples() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example title="Demo" source="local/documented/typography-demo.tsx">
        <Preview1 />
      </Example>
      <Example title="H1" source="documented/typography-h1.tsx">
        <Preview2 />
      </Example>
      <Example title="H2" source="local/documented/typography-h2.tsx">
        <Preview3 />
      </Example>
      <Example title="H3" source="documented/typography-h3.tsx">
        <Preview4 />
      </Example>
      <Example title="H4" source="documented/typography-h4.tsx">
        <Preview5 />
      </Example>
      <Example title="P" source="documented/typography-p.tsx">
        <Preview6 />
      </Example>
      <Example title="Blockquote" source="documented/typography-blockquote.tsx">
        <Preview7 />
      </Example>
      <Example title="Table" source="documented/typography-table.tsx">
        <Preview8 />
      </Example>
      <Example title="List" source="documented/typography-list.tsx">
        <Preview9 />
      </Example>
      <Example title="Inline Code" source="documented/typography-inline-code.tsx">
        <Preview10 />
      </Example>
      <Example title="Lead" source="documented/typography-lead.tsx">
        <Preview11 />
      </Example>
      <Example title="Large" source="documented/typography-large.tsx">
        <Preview12 />
      </Example>
      <Example title="Small" source="documented/typography-small.tsx">
        <Preview13 />
      </Example>
      <Example title="Muted" source="documented/typography-muted.tsx">
        <Preview14 />
      </Example>
      <Example title="RTL" source="local/documented/typography-rtl.tsx">
        <DocumentedRtl><Preview15 /></DocumentedRtl>
      </Example>
    </ExampleWrapper>
  );
}
