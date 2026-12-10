import { artistSlug, splitArtists } from "@/lib/artistName";
import { ARTIST_PHOTOS, type ArtistPhotoOverrides } from "@/lib/artistPhotos";
import { readJson, writeJson } from "@/lib/server/store";

/**
 * Auto-fetch a real artist portrait when a profile is created / has no
 * photo. Sources, in order (no AI-generated faces, ever):
 *   1. Wikipedia (en, then bn) page image — free licence
 *   2. Deezer artist API picture_xl
 *   3. MusicBrainz -> Wikidata P18 image (Wikimedia Commons)
 * iTunes is intentionally not used for the portrait itself: its API
 * only returns album artwork, which would put a song cover on the
 * artist profile. The admin can still override any photo in
 * /admin/artists; an admin-saved empty photo locks the initials avatar
 * and is never auto-filled. Results (and misses, for 30 days) are
 * cached in Blob meta/artists.json alongside the admin overrides.
 */

const PATH = "meta/artists.json";
const MISS_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const UA = "Wavvy/1.0 (https://wavvyplay.vercel.app; artist photo lookup)";

export type PhotoResult = { photo: string; source: string };

const norm = (s: string) =>
  (s || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

/** Full name first, then the first-billed artist of a duo/collab. */
function nameVariants(name: string): string[] {
  const clean = name.trim();
  const first = clean.split(/\s+(?:&|and|x|×|,)\s+/i)[0]?.trim();
  return [...new Set([clean, first].filter(Boolean) as string[])];
}

async function fetchJson(url: string, timeoutMs = 7000): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

const MUSIC_WORDS =
  /band|singer|music|song|vocalist|rapper|musician|artist|duo|group|গায়ক|গায়িকা|ব্যান্ড|সংগীত|শিল্পী|কণ্ঠশিল্পী/i;

function titleMatches(title: string, name: string): boolean {
  // Exact title, or the same title with a disambiguator:
  // "Nemesis (Bangladeshi band)" yes; "James Righton" for "James" no,
  // "Miles Davis" for the band "Miles" no, "Nancy Pelosi" no.
  const t = norm(title);
  const n = norm(name);
  if (!t || !n) return false;
  if (t !== n) return false;
  // A disambiguated alias ("Arbovirus (Bangladeshi band)") must match
  // that exact page, not a same-named foreign artist's page.
  if (name.includes("("))
    return title.trim().toLowerCase().startsWith(name.trim().toLowerCase());
  return title.trim().toLowerCase() === name.trim().toLowerCase() ||
    title.trim().toLowerCase().startsWith(`${name.trim().toLowerCase()} (`) ||
    norm(title.replace(/\(.*?\)/g, "")) === n;
}

/** Library name -> the name reference sources know the artist by. */
const SEARCH_ALIASES: Record<string, string[]> = {
  "arnob chowdhury": ["Shayan Chowdhury Arnob"],
  james: ["James (musician)"],
  nancy: ["Nancy (Bangladeshi singer)"],
  "অতল জলের গান": ["Joler Gaan"],
  aurthohin: ["Aurthohin (band)"],
  souls: ["Souls (Bangladeshi band)"],
  miles: ["Miles (Bangladeshi band)"],
  feedback: ["Feedback (Bangladeshi band)"],
  encore: ["Encore (Bangladeshi band)"],
  black: ["Black (Bangladeshi band)"],
  ashes: ["Ashes (Bangladeshi band)"],
  arbovirus: ["Arbovirus (Bangladeshi band)"],
  renaissance: ["Renaissance (Bangladeshi band)"],
  "renaissance band": ["Renaissance (Bangladeshi band)"],
};

async function fromWikipedia(name: string): Promise<PhotoResult | null> {
  for (const lang of ["en", "bn"]) {
    // Exact-title lookup first (one cheap call, no search noise).
    const exact = new URLSearchParams({
      action: "query", format: "json", redirects: "1",
      prop: "pageimages|extracts", piprop: "thumbnail", pithumbsize: "500",
      exintro: "1", explaintext: "1", exsentences: "2", titles: name,
    });
    const d = await fetchJson(`https://${lang}.wikipedia.org/w/api.php?${exact}`);
    for (const page of Object.values<any>(d?.query?.pages || {})) {
      const thumb = page?.thumbnail?.source?.split("?")[0];
      // Exact title alone is not enough ("Black" the colour, "Bay of
      // Bengal" the sea, "Popeye"): the intro must be about music.
      if (thumb && !/logo/i.test(thumb) && titleMatches(page.title, name) && MUSIC_WORDS.test(page.extract || "")) {
        return { photo: thumb, source: `wikipedia-${lang}` };
      }
    }
    // Search for disambiguated pages ("Nemesis (Bangladeshi band)").
    for (const q of [`${name} band`, `${name} singer`]) {
      const params = new URLSearchParams({
        action: "query", format: "json", generator: "search",
        gsrsearch: q, gsrnamespace: "0", gsrlimit: "5",
        prop: "pageimages|extracts", piprop: "thumbnail", pithumbsize: "500",
        exintro: "1", explaintext: "1", exsentences: "2",
      });
      const s = await fetchJson(`https://${lang}.wikipedia.org/w/api.php?${params}`);
      const pages = Object.values<any>(s?.query?.pages || {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      for (const page of pages) {
        const thumb = page?.thumbnail?.source?.split("?")[0];
        if (!thumb || /logo/i.test(thumb) || !titleMatches(page.title, name)) continue;
        // A same-named non-music page must not win.
        if (!MUSIC_WORDS.test(page.extract || "") && !MUSIC_WORDS.test(page.title)) continue;
        return { photo: thumb, source: `wikipedia-${lang}` };
      }
    }
  }
  return null;
}

async function fromDeezer(name: string): Promise<PhotoResult | null> {
  const d = await fetchJson(
    `https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=5`
  );
  for (const a of d?.data || []) {
    if (norm(a?.name) !== norm(name)) continue;
    const pic = a.picture_xl || a.picture_big || a.picture_medium;
    // Deezer serves a placeholder silhouette for artists with no photo.
    if (!pic || pic.includes("/artist//") || pic.includes("d41d8cd98f00b204e9800998ecf8427e")) continue;
    return { photo: pic, source: "deezer" };
  }
  return null;
}

async function fromMusicBrainz(name: string): Promise<PhotoResult | null> {
  const d = await fetchJson(
    `https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(`artist:"${name}"`)}&fmt=json&limit=5`
  );
  const hit = (d?.artists || []).find(
    (a: any) =>
      (a.score ?? 0) >= 90 &&
      (norm(a.name) === norm(name) ||
        (a.aliases || []).some((al: any) => norm(al.name) === norm(name)))
  );
  if (!hit?.id) return null;
  const rel = await fetchJson(
    `https://musicbrainz.org/ws/2/artist/${hit.id}?inc=url-rels&fmt=json`
  );
  const wd = (rel?.relations || []).find((r: any) => r.type === "wikidata")?.url?.resource;
  const qid = wd?.match(/Q\d+/)?.[0];
  if (!qid) return null;
  const entity = await fetchJson(
    `https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`
  );
  const file =
    entity?.entities?.[qid]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  if (!file) return null;
  return {
    photo: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=500`,
    source: "musicbrainz-wikidata",
  };
}

export async function fetchArtistPhoto(name: string): Promise<PhotoResult | null> {
  const aliases = SEARCH_ALIASES[name.trim().toLowerCase()] || [];
  // Ambiguous names (Black, James, Encore…) must never fall back to the
  // bare name — that lands on a different same-named artist abroad.
  for (const variant of aliases.length ? aliases : nameVariants(name)) {
    const hit =
      (await fromWikipedia(variant)) ||
      (await fromDeezer(variant)) ||
      (await fromMusicBrainz(variant));
    if (hit) return hit;
  }
  return null;
}

function needsPhoto(name: string, photos: ArtistPhotoOverrides): boolean {
  const slug = artistSlug(name);
  if (ARTIST_PHOTOS[slug]) return false;
  const entry = photos[slug];
  if (!entry) return true;
  if (entry.photo) return false;
  // Empty photo: admin lock (never fill) or a cached auto-miss (retry
  // after the TTL so new Wikipedia/Deezer photos eventually land).
  if (!entry.miss) return false;
  return Date.now() - (entry.checkedAt || 0) > MISS_TTL_MS;
}

/**
 * Fill in missing photos for the given artists (bounded batch), cache
 * hits and misses in Blob, and return the merged photo map.
 */
export async function ensureArtistPhotos(
  names: string[],
  limit = 8
): Promise<{ photos: ArtistPhotoOverrides; added: string[]; missed: string[] }> {
  const photos: ArtistPhotoOverrides = await readJson<ArtistPhotoOverrides>(PATH, {}).catch((): ArtistPhotoOverrides => ({}));
  const missing = [...new Map(names.flatMap((n) => splitArtists(n)).map((n) => [artistSlug(n), n])).values()]
    .filter((n) => n && n !== "Unknown Artist" && needsPhoto(n, photos))
    .slice(0, limit);
  if (!missing.length) return { photos, added: [], missed: [] };

  const added: string[] = [];
  const missed: string[] = [];
  // Small parallel pool: polite to the free APIs, fast enough to backfill.
  const queue = [...missing];
  await Promise.all(
    Array.from({ length: Math.min(4, queue.length) }, async () => {
      while (queue.length) {
        const name = queue.shift()!;
        const hit = await fetchArtistPhoto(name).catch(() => null);
        const slug = artistSlug(name);
        if (hit) {
          photos[slug] = { name, photo: hit.photo, source: hit.source, auto: true };
          added.push(name);
        } else {
          photos[slug] = { name, photo: "", miss: true, checkedAt: Date.now(), auto: true };
          missed.push(name);
        }
      }
    })
  );
  // Re-read before writing so a concurrent admin override is not lost;
  // admin entries (non-auto) always win over our auto results.
  const latest: ArtistPhotoOverrides = await readJson<ArtistPhotoOverrides>(PATH, {}).catch(() => photos);
  for (const [slug, entry] of Object.entries(photos)) {
    if (!latest[slug] || latest[slug].auto) latest[slug] = entry;
  }
  await writeJson(PATH, latest).catch(() => {});
  return { photos: latest, added, missed };
}

export async function ensureArtistPhoto(name: string): Promise<void> {
  if (!name) return;
  // Duet credit: fetch a portrait for EACH singer, not the combined name.
  const names = splitArtists(name);
  await ensureArtistPhotos(names, Math.max(1, names.length)).catch(() => {});
}
