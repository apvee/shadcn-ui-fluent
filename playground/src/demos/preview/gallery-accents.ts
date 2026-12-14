export const galleryAccents = {
  web: "Web blue",
  teams: "Teams purple",
  office: "Office orange",
} as const;

export type GalleryAccent = keyof typeof galleryAccents;

export function galleryAccent(value: string | null): GalleryAccent {
  return value === "teams" || value === "office" ? value : "web";
}
