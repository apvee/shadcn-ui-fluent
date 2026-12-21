import { webDarkTheme, webLightTheme } from "@fluentui/react-components"
import { createRoot } from "react-dom/client"
import { FluentDocumentProvider } from "../../../theme/src/FluentDocumentProvider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Deadlines } from "./deadlines"

const row = { display: "flex", alignItems: "center", gap: 10 }

function Profile() {
  return (
    <main style={{ padding: 18, backgroundColor: "var(--secondary)", minHeight: "100vh" }}>
      <Card>
        <CardContent>
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ ...row, justifyContent: "space-between" }}>
              <strong style={{ fontSize: 18 }}>Profilo</strong>
              <Badge>Attivo</Badge>
            </div>
            <Tabs defaultValue="account">
              <TabsList variant="line">
                <TabsTrigger value="account">Account</TabsTrigger>
                <TabsTrigger value="settings">Preferenze</TabsTrigger>
              </TabsList>
            </Tabs>
            <div style={{ display: "grid", gap: 5 }}>
              <label htmlFor="name">Nome</label>
              <Input id="name" defaultValue="Mario Rossi" />
            </div>
            <InputGroup>
              <InputGroupAddon>@</InputGroupAddon>
              <InputGroupInput placeholder="Nome utente" />
            </InputGroup>
            <Input aria-invalid="true" defaultValue="mario@" aria-label="Email" />
            <Input disabled defaultValue="Solo amministratori" aria-label="Disabilitato" />
            <div style={row}>
              <Checkbox defaultChecked aria-label="Avvisi" />Avvisi
              <span style={{ flex: 1 }} />
              <Switch defaultChecked aria-label="Sincronizza" />Sincronizza
            </div>
            <div style={row}>
              <Button>Salva</Button>
              <Button variant="outline">Annulla</Button>
              <Button disabled>Invia</Button>
            </div>
            <div style={row}>
              <Popover>
                <PopoverTrigger render={<Button variant="secondary" />}>Dettagli</PopoverTrigger>
                <PopoverContent>Ultimo accesso oggi</PopoverContent>
              </Popover>
              <Dialog>
                <DialogTrigger render={<Button variant="ghost" />}>Apri finestra</DialogTrigger>
                <DialogContent>
                  <DialogTitle>Confermi le modifiche?</DialogTitle>
                  <DialogDescription>Le preferenze saranno salvate.</DialogDescription>
                  <Button>Conferma</Button>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}

const theme = matchMedia("(prefers-color-scheme: dark)").matches ? webDarkTheme : webLightTheme
createRoot(document.getElementById("root")!).render(
  <FluentDocumentProvider theme={{ ...theme, fontFamilyBase: "Geist Variable, sans-serif" }}>
    {document.body.dataset.view === "scadenze" ? <Deadlines /> : <Profile />}
  </FluentDocumentProvider>
)
