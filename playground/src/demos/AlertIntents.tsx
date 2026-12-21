import { CheckmarkCircleFilled } from "@fluentui/react-icons/svg/checkmark-circle";
import { DiamondDismissFilled } from "@fluentui/react-icons/svg/diamond-dismiss";
import { InfoFilled } from "@fluentui/react-icons/svg/info";
import { WarningFilled } from "@fluentui/react-icons/svg/warning";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Example, ExampleWrapper } from "./example";

const examples = [
  { intent: "info", className: "fluent-intent-info", Icon: InfoFilled, title: "Information", message: "Your report is available in Downloads." },
  { intent: "success", className: "fluent-intent-success", Icon: CheckmarkCircleFilled, title: "Saved", message: "Your changes have been saved." },
  { intent: "warning", className: "fluent-intent-warning", Icon: WarningFilled, title: "Warning", message: "You’re running low on storage." },
  { intent: "error", className: "fluent-intent-error", Icon: DiamondDismissFilled, title: "Error", message: "The upload failed. Try again." },
] as const;

export default function AlertIntents() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example fluent title="Fluent intents">
        <div className="grid gap-3 sm:grid-cols-2">
          {examples.map(({ intent, className, Icon, title, message }) => (
            <div key={intent} className="grid gap-1">
              <code className="font-sans text-xs wrap-anywhere text-muted-foreground">{className}</code>
              <Alert className={className}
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
