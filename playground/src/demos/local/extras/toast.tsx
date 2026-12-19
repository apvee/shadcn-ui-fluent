import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Toast,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  createToastManager,
  useToastManager,
} from "@/components/ui/toast"
import { Example, ExampleWrapper } from "@/demos/example"

export default function ToastExamples() {
  const [manager] = useState(createToastManager)

  return (
    <ExampleWrapper className="min-h-0">
      <Example fluent title="Inverted appearance (Fluent)">
        <ToastProvider toastManager={manager} limit={1}>
          <Button variant="outline" onClick={() => manager.add({
            title: "Report is ready",
            description: "Find the export in Downloads.",
          })}>
            Show toast
          </Button>
          <ToastPortal>
            <ToastViewport>
              <InvertedToasts />
            </ToastViewport>
          </ToastPortal>
        </ToastProvider>
      </Example>
    </ExampleWrapper>
  )
}

function InvertedToasts() {
  const { toasts } = useToastManager()

  return toasts.map((toast) => (
    <Toast key={toast.id} toast={toast} className="bg-foreground text-background">
      <ToastContent>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <ToastTitle />
          <ToastDescription className="text-inherit" />
        </div>
        <ToastClose className="text-inherit hover:bg-background/15 hover:text-inherit" />
      </ToastContent>
    </Toast>
  ))
}
