import { componentNames as registryNames } from "./catalog.generated.ts";
import { documentedComponentNames } from "./documented/catalog.generated.ts";

export const componentNames = [...registryNames, ...documentedComponentNames].sort();
export type ComponentName = typeof componentNames[number];

export function indexDemos(files: string[], suffix: ".tsx" | "-example.tsx") {
  const paths = new Map<string, string>();
  for (const file of files) {
    const name = file.slice(file.lastIndexOf("/") + 1, -suffix.length);
    if (!file.endsWith(suffix) || paths.has(name)) throw new Error("Invalid or duplicate demo: " + file);
    paths.set(name, file);
  }
  return paths;
}
