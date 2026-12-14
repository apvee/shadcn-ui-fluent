import { FluentProvider } from "@fluentui/react-components";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PortalBoundary } from "./PortalBoundary";
import { providerThemes } from "./providerThemes";

export default function ProviderExample({ mode }: { mode: "light" | "dark" }) {
  const [alternate, setAlternate] = useState(false);
  const customTheme = providerThemes[alternate ? "green" : "purple"][mode];

  return (
    <FluentProvider theme={customTheme}>
      <PortalBoundary>
        <div className="playground-provider bg-background p-4 text-foreground sm:p-6">
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Token ereditati</CardTitle>
              <CardDescription>
                Seleziona Fluent UI 9 per vedere il primario personalizzato e la superficie dei popup.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button data-testid="provider-primary">Azione primaria</Button>
              <Button variant="outline" onClick={() => setAlternate((value) => !value)}>Cambia accento</Button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="outline" />}>Apri menu</DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuGroup>
                    <DropdownMenuItem>Profilo</DropdownMenuItem>
                    <DropdownMenuItem>Preferenze</DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <Select defaultValue="team">
                <SelectTrigger aria-label="Ambito"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="team">Team</SelectItem>
                    <SelectItem value="personal">Personale</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Dialog>
                <DialogTrigger render={<Button variant="outline" />}>Apri dialog</DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Dialog sotto FluentProvider</DialogTitle>
                    <DialogDescription>Modifica il testo e cambia accento a dialog aperto.</DialogDescription>
                  </DialogHeader>
                  <Label htmlFor="provider-input">Nota</Label>
                  <Input id="provider-input" defaultValue="Appunti" />
                  <div className="flex flex-wrap gap-2">
                    <Button data-testid="provider-portal-primary">Azione nel dialog</Button>
                    <Button variant="outline" onClick={() => setAlternate((value) => !value)}>Cambia accento</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      </PortalBoundary>
    </FluentProvider>
  );
}
