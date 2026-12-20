import { FluentSectionProvider } from "@apvee/shadcn-ui-fluent/section";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProjectCombobox } from "./ProjectCombobox";
import { providerThemes } from "../theme/providerThemes";

export default function ProviderExample({ mode }: { mode: "light" | "dark" }) {
  const noteId = useId();
  const [alternate, setAlternate] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [rtl, setRtl] = useState(false);
  const customTheme = providerThemes[alternate ? "green" : "purple"][mode];

  return (
    <FluentSectionProvider theme={customTheme} dir={rtl ? "rtl" : "ltr"}>
      <div className="playground-provider bg-background p-4 text-foreground sm:p-6">
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Inherited tokens</CardTitle>
            <CardDescription>
              The dialog and menu inherit this section’s colors, fonts and spacing through their portal,
              even when the catalog uses Nova.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button data-testid="provider-primary">Primary action</Button>
            <Button variant="outline" onClick={() => setAlternate((value) => !value)}>Change accent</Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>Open menu</DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuGroup>
                  <DropdownMenuItem>Profile</DropdownMenuItem>
                  <DropdownMenuItem>Preferences</DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Select defaultValue="team">
              <SelectTrigger aria-label="Scope"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="team">Team</SelectItem>
                  <SelectItem value="personal">Personal</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Dialog>
              <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Dialog inside FluentSectionProvider</DialogTitle>
                  <DialogDescription>Edit the note and change the accent while the dialog is open.</DialogDescription>
                </DialogHeader>
                <Label htmlFor={noteId}>Note</Label>
                <Input id={noteId} defaultValue="My notes" />
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => setRtl(value => !value)}>Switch direction</Button>
                  <Button data-testid="provider-portal-primary">Dialog action</Button>
                  <Button variant="outline" onClick={() => setAlternate((value) => !value)}>Change accent</Button>
                </div>
              </DialogContent>
            </Dialog>
            <div className="w-full">
              <p>React 18-compatible project picker</p>
              <ProjectCombobox disabled={disabled} />
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={disabled} onChange={event => setDisabled(event.target.checked)} />
                Disable project picker
              </label>
            </div>
          </CardContent>
        </Card>
      </div>
    </FluentSectionProvider>
  );
}
