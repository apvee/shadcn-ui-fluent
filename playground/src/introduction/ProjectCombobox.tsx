import { Combobox as Base } from "@base-ui/react/combobox";
import {
  Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger,
} from "@/components/ui/combobox";

export function ProjectCombobox({ disabled = false }: { disabled?: boolean }) {
  return (
    <Combobox items={["Orders", "Sales"]} disabled={disabled}>
      <ComboboxInput
        aria-label="Find a project"
        placeholder="Find a project"
        showTrigger={false}
        render={<input data-slot="input-group-control" className="h-8 min-w-0 flex-1 bg-transparent px-2.5 py-1 text-base outline-none md:text-sm" />}
      >
        <ComboboxTrigger aria-label="Open projects" />
        <Base.Clear aria-label="Clear project">×</Base.Clear>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxList>
          {item => <ComboboxItem key={item} value={item}>{item}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
