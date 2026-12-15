import { FileTextIcon } from "lucide-react";
import { Attachment, AttachmentContent, AttachmentMedia, AttachmentTitle } from "@/components/ui/attachment";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent, MessageGroup } from "@/components/ui/message";
import { useTranslation, type Translations } from "@/demos/documented/language-selector";

const translations = {
  en: { dir: "ltr", values: { request: "Can you send the report?", reply: "Here it is." } },
  ar: { dir: "rtl", values: { request: "هل يمكنك إرسال التقرير؟", reply: "تفضل." } },
  he: { dir: "rtl", values: { request: "אפשר לשלוח את הדוח?", reply: "הנה הדוח." } },
} satisfies Translations;

export default function Conversation() {
  const { t } = useTranslation(translations);
  return (
    <MessageGroup>
      <Message>
        <MessageContent>
          <Bubble variant="muted"><BubbleContent>{t.request}</BubbleContent></Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble align="end"><BubbleContent>{t.reply}</BubbleContent></Bubble>
          <Attachment size="sm">
            <AttachmentMedia><FileTextIcon /></AttachmentMedia>
            <AttachmentContent><AttachmentTitle dir="ltr">Report.pdf</AttachmentTitle></AttachmentContent>
          </Attachment>
        </MessageContent>
      </Message>
    </MessageGroup>
  );
}
