// Adapted from the pinned shadcn/ui message-scroller-visibility example. MIT, see LICENSE.shadcn.md.
import { createChat, getMessageText } from "@/demos/mock-ai";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import {
  MessageScroller, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider,
  MessageScrollerViewport, useMessageScroller, useMessageScrollerVisibility,
} from "@/components/ui/message-scroller";

const chat = createChat()
  .user("Review the incident handoff and tell me what to read first.", {
    id: "vis-brief",
  })
  .assistant(
    "Start with the summary and the impact section. The regression affected the upload queue, but the recovery path completed for every queued job."
  )
  .user("What was the customer impact?", {
    id: "vis-impact",
  })
  .assistant(
    "Impact was limited to delayed processing.\n\nNo records were dropped, and the reconciliation worker confirmed each retry batch. Support saw confusion from two customers, but there were no checkout or billing errors."
  )
  .user("What actions are open?", {
    id: "vis-actions",
  })
  .assistant(
    "Keep the retry window enabled until the next deploy, then add a queue-depth alert as the long-term fix.\n\nThe alert should fire on sustained queue growth, not a single short spike."
  )
  .user("Give me the follow-up checklist.", {
    id: "vis-checklist",
  })
  .assistant(
    "After that, compare the queue recovery graph with the deploy timeline so the handoff shows exactly when processing returned to baseline. That makes it easier for support and engineering to answer the same customer questions without re-reading the whole incident thread.\n\nI would also add a short owner note beside each follow-up item. The checklist is small, but ownership keeps the retry-window decision, alert tuning, and support macro from drifting into separate follow-up conversations.\n\nKeep the retry window enabled until the next deploy, then add a queue-depth alert as the long-term fix.\n\nThe alert should fire on sustained queue growth, not a single short spike."
  )

const messages = chat.get()
const userMessages = messages.filter((message) => message.role === "user")

export default function TranscriptExample() {
  return (
    <MessageScrollerProvider scrollMargin={12}>
      <div className="grid gap-3 rounded-lg border fluent-border-subtle bg-card p-3 text-card-foreground">
        <Outline />
        <MessageScroller className="h-64">
          <MessageScrollerViewport
            aria-label="Incident handoff"
            tabIndex={0}
            className="fluent-focus-inset forced-colors:focus-visible:outline-current
              in-[.playground:not(.fluent)]:focus-visible:outline-2
              in-[.playground:not(.fluent)]:focus-visible:-outline-offset-2
              in-[.playground:not(.fluent)]:focus-visible:outline-current"
          >
            <MessageScrollerContent className="p-3">
              {messages.map(message => (
                <MessageScrollerItem key={message.id} messageId={message.id} scrollAnchor={message.role === "user"}>
                  <p className={message.role === "user" ? "font-semibold" : "whitespace-pre-line"}>
                    {getMessageText(message)}
                  </p>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </div>
    </MessageScrollerProvider>
  );
}

function Outline() {
  const { scrollToMessage } = useMessageScroller();
  const { currentAnchorId } = useMessageScrollerVisibility();
  return (
    <Popover>
      <PopoverTrigger render={<Button className="justify-self-start" variant="outline" />}>
        Open transcript outline
      </PopoverTrigger>
      <PopoverContent align="start" className="max-w-[90vw]">
        <PopoverTitle>Incident handoff</PopoverTitle>
        {userMessages.map(message => (
          <button key={message.id} type="button" aria-current={currentAnchorId === message.id ? "location" : undefined}
            className="fluent-interactive-subtle fluent-focus-inset rounded-md px-2 py-1 text-start aria-[current=location]:underline in-[.playground:not(.fluent)]:hover:bg-accent in-[.playground:not(.fluent)]:aria-[current=location]:bg-accent"
            onClick={() => scrollToMessage(message.id, {
              align: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            })}>
            {getMessageText(message)}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
