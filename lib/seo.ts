/** Pretty, trustworthy share URLs + site constants (client-safe). */
export const SITE_URL = "https://wavvyplay.vercel.app";
export const SITE_NAME = "Wavvy";

export function slugifyText(text: string): string {
  const s = (text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return s || "song";
}

/**
 * /song/nodir-kul-MX_307s6-CE — readable title + stable id suffix.
 * Requested songs: id is yt-<videoId>, suffix is the videoId.
 * Uploaded songs: suffix is the stored id.
 */
export function songSlug(title: string, id: string | number): string {
  const raw = String(id);
  const suffix = raw.startsWith("yt-") ? raw.slice(3) : raw;
  return `${slugifyText(title)}-${suffix}`;
}
export function songPath(track: { title: string; id: string | number }): string {
  return `/song/${songSlug(track.title, track.id)}`;
}
