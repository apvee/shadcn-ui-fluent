export const galleryAccents = {
  web: "Blu Web",
  teams: "Viola Teams",
  office: "Arancione Office",
} as const;

export type GalleryAccent = keyof typeof galleryAccents;

export function galleryAccent(value: string | null): GalleryAccent {
  return value === "teams" || value === "office" ? value : "web";
}
