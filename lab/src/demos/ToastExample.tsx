"use client"

import { useEffect, useState } from "react"

import {
  Example,
  ExampleWrapper,
} from "@/demos/example"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import "./toast-positions.css"
import {
  Toast,
  ToastClose,
  ToastContent,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  Toaster,
  createToastManager,
  toast,
  useToastManager,
} from "@/components/ui/toast"

const toastVariants = [
  { type: "info", label: "Info", title: "Report available", description: "You can find it in Downloads." },
  { type: "success", label: "Success", title: "Changes saved", description: "Your settings are up to date." },
  { type: "warning", label: "Warning", title: "Storage almost full", description: "Free up space to continue uploading files." },
  { type: "error", label: "Error", title: "Upload failed", description: "Try uploading the file again." },
  { type: "loading", label: "Loading", title: "Preparing export", description: "The report is being generated." },
] as const

const toastPositions = [
  { value: "top-start", label: "Top start", alignment: "start" },
  { value: "top", label: "Top center", alignment: "center" },
  { value: "top-end", label: "Top end", alignment: "end" },
  { value: "bottom-start", label: "Bottom start", alignment: "start" },
  { value: "bottom", label: "Bottom center", alignment: "center" },
  { value: "bottom-end", label: "Bottom end", alignment: "end" },
] as const

export default function ToastExample() {
  return (
    <Toaster>
      <ExampleWrapper>
        <ToastBasic />
        <ToastVariants />
        <ToastWithAction />
        <ToastPromise />
        <ToastWithProgress />
        <ToastPositions />
      </ExampleWrapper>
    </Toaster>
  )
}

function ToastVariants() {
  return (
    <Example title="Variants" className="items-center justify-center">
      <div className="flex flex-wrap justify-center gap-2">
        {toastVariants.map(({ type, label, title, description }) => (
          <Button
            key={type}
            variant="outline"
            onClick={() => toast.add({ type, title, description })}
          >
            {label}
          </Button>
        ))}
      </div>
    </Example>
  )
}

function ToastBasic() {
  return (
    <Example title="Basic" className="items-center justify-center">
      <Button
        variant="outline"
        className="w-fit"
        onClick={() =>
          toast.add({
            title: "Event created",
            description: "Sunday, December 3 at 9:00 AM",
          })
        }
      >
        Show Toast
      </Button>
    </Example>
  )
}

function ToastWithAction() {
  function showToast() {
    const id = toast.add({
      title: "Event created",
      description: "You can undo this action.",
      actionProps: {
        children: "Undo",
        onClick() {
          toast.close(id)
          toast.add({
            description: "Event creation undone.",
          })
        },
      },
    })
  }

  return (
    <Example title="With Action" className="items-center justify-center">
      <Button variant="outline" className="w-fit" onClick={showToast}>
        Show Toast
      </Button>
    </Example>
  )
}

function ToastPromise() {
  function showToast(shouldFail: boolean) {
    const request = new Promise<void>((resolve, reject) => {
      window.setTimeout(() => {
        if (shouldFail) {
          reject(new Error("Could not create event."))
        } else {
          resolve()
        }
      }, 2000)
    })

    void toast
      .promise(request, {
        loading: "Creating event…",
        success: "Event created.",
        error: "Could not create event.",
      })
      .catch(() => undefined)
  }

  return (
    <Example title="Promise" className="items-center justify-center">
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => showToast(false)}>
          Create Event
        </Button>
        <Button variant="outline" onClick={() => showToast(true)}>
          Simulate Failure
        </Button>
      </div>
    </Example>
  )
}

function ToastWithProgress() {
  const [manager] = useState(createToastManager)

  function showToast() {
    manager.add({
      title: "Downloading report",
      timeout: 0,
    })
  }

  return (
    <Example title="With Progress" className="items-center justify-center">
      <ToastProvider toastManager={manager}>
        <Button variant="outline" onClick={showToast}>
          Download Report
        </Button>
        <ToastPortal>
          <ToastViewport className="sm:right-auto sm:left-4">
            <ToastProgressList />
          </ToastViewport>
        </ToastPortal>
      </ToastProvider>
    </Example>
  )
}

function ToastProgressList() {
  const { toasts, close } = useToastManager()

  return toasts.map((download) => (
    <Toast key={download.id} toast={download}>
      <ToastContent>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <ToastTitle />
          {download.transitionStatus !== "ending" && (
            <ToastDownloadProgress onComplete={() => {
              close(download.id)
              toast.add({
                title: "Download complete",
                description: "The report is ready.",
                type: "success",
              })
            }} />
          )}
        </div>
        <ToastClose />
      </ToastContent>
    </Toast>
  ))
}

function ToastDownloadProgress({ onComplete }: { onComplete: () => void }) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (value === 100) {
        onComplete()
      } else {
        setValue(value + 10)
      }
    }, 350)

    return () => window.clearTimeout(timer)
  }, [value, onComplete])

  return (
    <Progress aria-label="Download progress" value={value} />
  )
}

function ToastPositions() {
  const [manager] = useState(createToastManager)
  const [position, setPosition] = useState<(typeof toastPositions)[number]>(toastPositions[5])
  const isTop = position.value.startsWith("top")

  function showToast(nextPosition: typeof position) {
    setPosition(nextPosition)
    manager.add({ id: "position-preview", title: nextPosition.label })
  }

  return (
    <Example title="Positions" className="items-center justify-center">
      <ToastProvider toastManager={manager} limit={1}>
        <div className="grid grid-cols-3 gap-2">
          {toastPositions.map((option) => (
            <Button key={option.value} variant="outline" onClick={() => showToast(option)}>
              {option.label}
            </Button>
          ))}
        </div>
        <ToastPortal>
          <ToastViewport
            data-toast-positions=""
            className="w-[calc(100%-2rem)]"
            style={{
              top: isTop ? "1rem" : "auto",
              bottom: isTop ? "auto" : "1rem",
              insetInlineStart: position.alignment === "end" ? "auto" : "1rem",
              insetInlineEnd: position.alignment === "start" ? "auto" : "1rem",
              marginInline: position.alignment === "center" ? "auto" : 0,
            }}
          >
            <PositionedToast isTop={isTop} />
          </ToastViewport>
        </ToastPortal>
      </ToastProvider>
    </Example>
  )
}

function PositionedToast({ isTop }: { isTop: boolean }) {
  const { toasts } = useToastManager()

  return toasts.map((item) => (
    <Toast key={item.id} toast={item} className={isTop ? "top-0 bottom-auto" : undefined}>
      <ToastContent>
        <div className="min-w-0 flex-1">
          <ToastTitle />
        </div>
        <ToastClose />
      </ToastContent>
    </Toast>
  ))
}
