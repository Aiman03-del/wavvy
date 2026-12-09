/**
 * Duplicate-song identity (client + server safe).
 *
 * The same song must never enter Wavvy twice. Two songs are the same
 * when their YouTube videoId matches, OR when the normalized
 * title + artist match — so "Tum Hi Ho (Official Video)" by
 * "Arijit Singh" and "tum hi ho" by "ARIJIT SINGH - Topic" collide,
 * while genuinely different versions (remix, live, cover, acoustic,
 * part 2…) stay distinct because those words are kept.
 */
import { artistKey } from "@/lib/artistName";
import { SITE_URL, songSlug } from "@/lib/seo";

/** Decoration words that never change which song it is. */
const TITLE_NOISE = new Set([
  "official", "video", "audio", "lyrics", "lyric", "song", "full",
  "hd", "4k", "8k", "mv", "visualizer", "visualiser", "hq",
  "remastered", "remaster", "explicit", "clean", "version",
  "with", "from", "the", "a", "an",
]);

const stripAccents = (s: string) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Collapse doubled letters so spelling variants match: Chirkut = Chirkutt. */
const collapseDoubles = (s: string) => s.replace(/([a-z])\1+/g, "$1");

/** Artist identity: canonical key, collaborator order ignored. */
export function artistDupKey(artist: string): string {
  return collapseDoubles(artistKey(artist || ""))
    .split(/\s+and\s+|\s*&\s*|,\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
    .sort()
    .join(" & ");
}

/** Normalized song title, with the artist's own name removed. */
export function titleDupKey(title: string, artist = ""): string {
  let s = stripAccents((title || "").toLowerCase());
  // Drop bracketed decoration: (Official Video), [Lyrics], {HD}…
  s = s.replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}/g, " ");
  // "Title | Movie Name" / "Title - Label" tails after a pipe.
  s = s.split("|")[0];
  // Featuring credits are decoration, not identity.
  s = s.replace(/\b(feat|ft|featuring)\b.*$/i, " ");
  s = s.replace(/[^a-z0-9\u0980-\u09FF]+/g, " ").trim();
  // "artist title" / "title artist": remove the artist's words.
  const aKey = artistDupKey(artist);
  if (aKey) {
    for (const part of aKey.split(" & ")) {
      const words = part.split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      const phrase = words.join(" ");
      if (s === phrase) continue;
      if (s.startsWith(phrase + " ")) s = s.slice(phrase.length + 1);
      if (s.endsWith(" " + phrase)) s = s.slice(0, -(phrase.length + 1));
    }
  }
  const words = s
    .split(/\s+/)
    .filter((w) => w && !TITLE_NOISE.has(w))
    // Leading track numbers: "01 tum hi ho".
    .filter((w, i) => !(i === 0 && /^\d{1,3}$/.test(w)));
  return collapseDoubles(words.join(" ").trim());
}

/** Full duplicate key for a song. Empty when title/artist unknown. */
export function songDupKey(title: string, artist: string): string {
  const t = titleDupKey(title, artist);
  const a = artistDupKey(artist);
  if (!t || !a || a === "unknown artist") return "";
  return `${t}::${a}`;
}

export type ExistingSong = {
  id: string;
  title: string;
  artist: string;
  /** Pretty share path, e.g. /song/tum-hi-ho-abc123 */
  path: string;
  /** Absolute link to the existing song. */
  url: string;
  videoId?: string;
};

/** Build the "already exists" payload for a library song. */
export function existingSong(opts: {
  id: string;
  title: string;
  artist: string;
  videoId?: string;
}): ExistingSong {
  const slugId = opts.videoId ? `yt-${opts.videoId}` : opts.id;
  const path = `/song/${songSlug(opts.title, slugId)}`;
  return {
    id: opts.id,
    title: opts.title,
    artist: opts.artist,
    path,
    url: `${SITE_URL}${path}`,
    videoId: opts.videoId,
  };
}
