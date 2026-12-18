export function documentation(name: string) {
  if (name === "form") return "https://base-ui.com/react/components/form";
  if (name === "sonner") return "https://sonner.emilkowal.ski/toaster";
  return "https://ui.shadcn.com/docs/components/base/" + name;
}

export const notes: Record<string, string> = {
  accordion: "AccordionTrigger includes the header. AccordionContent exposes Base UI Panel props, but applies className to its inner content.",
  input: "Input wraps Base UI Input with the native React input contract. Base UI’s render prop is not exposed here.",
  command: "Command wraps cmdk. CommandDialog hosts it in a dialog. Pass filtering options to Command.",
  sidebar: "Use SidebarProvider for state. The collapsible prop accepts offcanvas, icon or none. The mobile sidebar opens as a sheet.",
  "date-picker": "Date Picker combines Calendar with a Popover and a trigger. The examples manage the selected date and input value in React.",
  "data-table": "Data Table is a composition. TanStack Table manages the rows, sorting, filters and pagination. The parts below render the interface.",
  typography: "Style native HTML with Tailwind utilities or opt into a Fluent text role. Choose a semantic element for your content. Fluent supplies the default text and monospace fonts inside its scope. There is no Typography component to install.",
  form: "This example uses Form directly from Base UI alongside shadcn fields and inputs.",
  sonner: "Toaster is the notification host. The toast function from Sonner creates notifications.",
  progress: "Pass value={null} for indeterminate progress. Base UI sets data-indeterminate automatically.",
  field: "Set data-invalid on Field and aria-invalid on the control. Set data-disabled on Field for the label and disable the control separately.",
  select: "SelectContent exposes Popup props and selected positioning options. The positioner is internal.",
  combobox: "ComboboxContent wraps the popup and forwards only the positioning options listed below.",
};
