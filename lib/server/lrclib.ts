/**
 * Synced lyrics from LRCLIB (lrclib.net) — free, no key.
 * Exact lookup by title+artist+duration first, then search with
 * best-match scoring. Returns LRC text ("[mm:ss.xx] line") when a
 * synced version exists, otherwise plain lyrics, otherwise null.
 */
type LrclibHit = {
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};

const HEADERS = { "User-Agent": "Wavvy (https://wavvyplay.vercel.app)" };

const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\u0980-\u09FF]+/g, " ").trim();

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

export async function fetchLrclibLyrics(
  title: string,
  artist: string,
  durationSec?: number
): Promise<string | null> {
  const cleanTitle = title.replace(/\s*[|(\[].*$/, "").trim() || title;
  const cleanArtist = artist.split(/\s*(?:&|,|feat\.?|ft\.?)\s*/i)[0].trim() || artist;

  // 1) Exact signature lookup.
  const exact = new URLSearchParams({ track_name: cleanTitle, artist_name: cleanArtist });
  if (durationSec) exact.set("duration", String(Math.round(durationSec)));
  const hit = (await getJson(`https://lrclib.net/api/get?${exact}`)) as LrclibHit | null;
  if (hit && !hit.instrumental && (hit.syncedLyrics || hit.plainLyrics)) {
    return hit.syncedLyrics || hit.plainLyrics || null;
  }

  // 2) Search, score by title/artist match + duration closeness.
  const q = new URLSearchParams({ track_name: cleanTitle, artist_name: cleanArtist });
  const results = (await getJson(`https://lrclib.net/api/search?${q}`)) as LrclibHit[] | null;
  if (!Array.isArray(results) || !results.length) return null;
  const nt = norm(cleanTitle);
  const na = norm(cleanArtist);
  const scored = results
    .filter((r) => !r.instrumental && (r.syncedLyrics || r.plainLyrics))
    .map((r) => {
      let score = 0;
      if (norm(r.trackName || "") === nt) score += 4;
      else if (norm(r.trackName || "").includes(nt) || nt.includes(norm(r.trackName || ""))) score += 2;
      if (norm(r.artistName || "") === na) score += 4;
      else if (norm(r.artistName || "").includes(na) || na.includes(norm(r.artistName || ""))) score += 2;
      if (durationSec && r.duration) {
        const diff = Math.abs(r.duration - durationSec);
        if (diff <= 3) score += 3;
        else if (diff <= 10) score += 1;
        else if (diff > 45) score -= 3;
      }
      if (r.syncedLyrics) score += 1;
      return { r, score };
    })
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best || best.score < 4) return null;
  return best.r.syncedLyrics || best.r.plainLyrics || null;
}
