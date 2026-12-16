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

export default function Gallery() {
  return (
    <SourceGroup>
      <div className="playground-gallery">
        {items.map(item => <GalleryItem key={item.file} {...item} />)}
      </div>
    </SourceGroup>
  );
}
