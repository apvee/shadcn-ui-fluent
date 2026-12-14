import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Example, ExampleWrapper } from "@/demos/example"

export default function DialogFooterExample() {
  return (
    <ExampleWrapper>
      <Example title="Automatic footer close">
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>
            View update
          </DialogTrigger>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Update complete</DialogTitle>
              <DialogDescription>Your changes are ready to use.</DialogDescription>
            </DialogHeader>
            <DialogFooter showCloseButton />
          </DialogContent>
        </Dialog>
      </Example>
    </ExampleWrapper>
  )
}
