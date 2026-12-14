import { CheckmarkCircleFilled } from "@fluentui/react-icons/svg/checkmark-circle";
import { DiamondDismissFilled } from "@fluentui/react-icons/svg/diamond-dismiss";
import { InfoFilled } from "@fluentui/react-icons/svg/info";
import { WarningFilled } from "@fluentui/react-icons/svg/warning";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Example, ExampleWrapper } from "./example";

const examples = [
  { intent: "info", Icon: InfoFilled, title: "Informazione", message: "Il report è disponibile in Download." },
  { intent: "success", Icon: CheckmarkCircleFilled, title: "Salvato", message: "Le modifiche sono state salvate." },
  { intent: "warning", Icon: WarningFilled, title: "Attenzione", message: "Lo spazio di archiviazione sta per esaurirsi." },
  { intent: "error", Icon: DiamondDismissFilled, title: "Errore", message: "Il caricamento è fallito. Riprova." },
] as const;

export default function AlertIntents() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example title="Intent Fluent">
        <div className="grid gap-3 sm:grid-cols-2">
          {examples.map(({ intent, Icon, title, message }) => (
            <div key={intent} className="grid gap-1">
              <code className="font-sans text-xs wrap-anywhere text-muted-foreground">data-intent="{intent}"</code>
              <Alert data-intent={intent}
                role={intent === "info" ? "status" : "alert"}
                variant={intent === "error" ? "destructive" : "default"}>
                <Icon aria-hidden="true" />
                <div className="min-w-0">
                  <AlertTitle className="inline">{title}.</AlertTitle>{" "}
                  <AlertDescription className="inline">{message}</AlertDescription>
                </div>
              </Alert>
            </div>
          ))}
        </div>
      </Example>
    </ExampleWrapper>
  );
}
