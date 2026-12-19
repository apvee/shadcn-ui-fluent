import type { MouseEvent } from "react";
import { componentNames, type ComponentName } from "./demos/catalog.ts";

export type Navigate = (event: MouseEvent<HTMLAnchorElement>, destination: Page) => void;

export const views = { introduction: "Introduction", gallery: "Gallery" };
export type Page = { view: keyof typeof views } | { view: "component"; name: ComponentName };

const specialNames: Partial<Record<ComponentName, string>> = {
  "input-otp": "Input OTP",
  "kbd": "Kbd",
  "sonner": "Sonner",
};

export function label(name: ComponentName) {
  return specialNames[name] ?? name.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
}

const normalize = (value: string) => value.toLowerCase().replace(/[\s-]/g, "");
const searchLabels = componentNames.map(name => normalize(label(name)));

export function searchComponents(search: string) {
  const query = normalize(search);
  if (!query) return componentNames;
  const matches: ComponentName[] = [];
  componentNames.forEach((name, index) => {
    if (searchLabels[index] === query) matches.unshift(name);
    else if (searchLabels[index].includes(query)) matches.push(name);
  });
  return matches;
}

// Keep Sidebar's public fragments. A bare title such as "simple" may already name an input.
export function exampleAnchor(title: string, existing?: string) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return existing ?? (slug.startsWith("fluent-") ? slug : "example-" + slug);
}

export function currentPage(search: string): Page {
  const params = new URLSearchParams(search);
  const name = componentNames.find((entry) => entry === params.get("component"));
  if (name) return { view: "component", name };
  const view = params.get("view");
  return { view: view === "gallery" ? view : "introduction" };
}

export function getHref(page: Page) {
  if (page.view === "component") return "?component=" + page.name;
  return page.view === "introduction" ? "?" : "?view=" + page.view;
}
