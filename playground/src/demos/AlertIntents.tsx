import { CheckmarkCircleFilled } from "@fluentui/react-icons/svg/checkmark-circle";
import { DiamondDismissFilled } from "@fluentui/react-icons/svg/diamond-dismiss";
import { InfoFilled } from "@fluentui/react-icons/svg/info";
import { WarningFilled } from "@fluentui/react-icons/svg/warning";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Example, ExampleWrapper } from "./example";

const examples = [
  { intent: "info", className: undefined, Icon: InfoFilled, title: "Information", message: "Your report is available in Downloads." },
  { intent: "success", className: "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950", Icon: CheckmarkCircleFilled, title: "Saved", message: "Your changes have been saved." },
  { intent: "warning", className: "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950", Icon: WarningFilled, title: "Warning", message: "You’re running low on storage." },
  { intent: "error", className: undefined, Icon: DiamondDismissFilled, title: "Error", message: "The upload failed. Try again." },
] as const;

export default function AlertIntents() {
  return (
    <ExampleWrapper className="md:grid-cols-1">
      <Example fluent title="Fluent intents">
        <div className="grid gap-3 sm:grid-cols-2">
          {examples.map(({ intent, className, Icon, title, message }) => (
            <div key={intent} className="grid gap-1">
              <code className="font-sans text-xs wrap-anywhere text-muted-foreground">{intent}</code>
              <Alert className={className}
                role={intent === "info" ? "status" : "alert"}
                variant={intent === "error" ? "destructive" : "default"}>
                <Icon aria-hidden="true" />
                <div className="min-w-0">
                  <AlertTitle className="inline">{title}.</AlertTitle>{" "}
                  <AlertDescription className="inline text-inherit">{message}</AlertDescription>
                </div>
              </Alert>
            </div>
          ))}
        </div>
      </Example>
    </ExampleWrapper>
  );
}
