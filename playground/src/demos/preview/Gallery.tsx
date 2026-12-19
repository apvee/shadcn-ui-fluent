import type { ComponentType } from "react";
import { SourceGroup, useExampleSource } from "@/source/SourceGroup";
import { galleryCards } from "./cards";

const modules = import.meta.glob<Record<string, ComponentType>>("/src/demos/{preview,local}/cards/*.tsx", { eager: true });
const items = galleryCards.map(file => {
  const components = Object.values(modules["/src/demos/" + file] ?? {});
  if (components.length !== 1) throw new Error("Expected one Gallery component in " + file);
  const title = file.split("/").at(-1)!.replace(".tsx", "").replaceAll("-", " ");
  return { Card: components[0], file, title };
});

function GalleryItem({ Card, file, title }: typeof items[number]) {
  const { anchor, button, panel } = useExampleSource(title, file);
  return (
    <div {...anchor} className="playground-gallery-item">
      <div className="mb-1 flex justify-end">{button}</div>
      <Card />
      {panel}
    </div>
  );
}

// Keep the browser's balanced columns until their width changes. Otherwise
// a shorter tab panel can move the active card to the end of another column.
function keepColumns(gallery: HTMLDivElement | null) {
  if (!gallery) return;
  const cards = Array.from(gallery.querySelectorAll<HTMLElement>(":scope > .playground-gallery-item"));
  let width = 0;
  const observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    for (const card of cards) card.style.breakBefore = "";
    const starts = cards.filter((card, i) => i > 0 && card.offsetLeft !== cards[i - 1].offsetLeft);
    for (const card of starts) card.style.breakBefore = "column";
  });
  observer.observe(cards[0]);
  return () => observer.disconnect();
}

export default function Gallery() {
  return (
    <SourceGroup>
      <div className="playground-gallery" ref={keepColumns}>
        {items.map(item => <GalleryItem key={item.file} {...item} />)}
      </div>
    </SourceGroup>
  );
}
