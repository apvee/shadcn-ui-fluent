import { Button } from "@/components/ui/button";
import {
  Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter,
  DrawerHeader, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";
import { useTranslation, type Translations } from "@/demos/documented/language-selector";

const translations = {
  en: { dir: "ltr", values: { title: "Delivery", details: "Arrives tomorrow", close: "Close" } },
  ar: { dir: "rtl", values: { title: "التوصيل", details: "يصل غدًا", close: "إغلاق" } },
  he: { dir: "rtl", values: { title: "משלוח", details: "יגיע מחר", close: "סגירה" } },
} satisfies Translations;

export default function DeliveryDrawer() {
  const { dir, t } = useTranslation(translations);
  return (
    <Drawer swipeDirection={dir === "rtl" ? "left" : "right"}>
      <DrawerTrigger render={<Button variant="outline" />}>{t.title}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t.title}</DrawerTitle>
          <DrawerDescription>{t.details}</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <DrawerClose render={<Button />}>{t.close}</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
