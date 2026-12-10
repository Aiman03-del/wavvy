import type { Track } from "@/lib/tracks";
import { artistSlug, splitArtists } from "@/lib/artistName";

export type Recommendation = { track: Track; reason: string };

/**
 * Personalized picks from listening history + likes + followed artists.
 * Scores every song by how much its artist / mood matches what the
 * user actually plays (recent plays weigh more), then returns the
 * best few with a human reason. No history yet -> trending order.
 */
export function recommend(
  tracks: Track[],
  history: { id: string; at: number }[],
  liked: Set<number | string>,
  follows: Set<string>,
  limit = 8
): Recommendation[] {
  if (!tracks.length) return [];
  const byId = new Map(tracks.map((t) => [String(t.id), t]));
  const artistScore = new Map<string, number>();
  const moodScore = new Map<string, number>();
  const played = new Set<string>();

  history.slice(0, 60).forEach((h, i) => {
    const t = byId.get(String(h.id));
    if (!t) return;
    played.add(String(t.id));
    const w = Math.max(1, 6 - Math.floor(i / 10)); // recent plays count more
    splitArtists(t.artist).forEach((n) => artistScore.set(artistSlug(n), (artistScore.get(artistSlug(n)) || 0) + w * 2));
    moodScore.set(t.mood, (moodScore.get(t.mood) || 0) + w);
  });
  liked.forEach((id) => {
    const t = byId.get(String(id));
    if (!t) return;
    splitArtists(t.artist).forEach((n) => artistScore.set(artistSlug(n), (artistScore.get(artistSlug(n)) || 0) + 6));
    moodScore.set(t.mood, (moodScore.get(t.mood) || 0) + 3);
  });
  follows.forEach((slug) => artistScore.set(slug, (artistScore.get(slug) || 0) + 8));

  const hasSignal = artistScore.size > 0;
  if (!hasSignal) {
    return tracks.slice(0, limit).map((track) => ({ track, reason: "Trending on Wavvy" }));
  }

  const topMood = [...moodScore.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return tracks
    .map((track, idx) => {
      const singers = splitArtists(track.artist);
      const a = Math.max(0, ...singers.map((n) => artistScore.get(artistSlug(n)) || 0));
      const matched = singers.find((n) => (artistScore.get(artistSlug(n)) || 0) === a) || track.artist;
      const m = moodScore.get(track.mood) || 0;
      const score = a * 2 + m + (played.has(String(track.id)) ? -4 : 2) - idx * 0.01;
      const reason =
        a >= 8 ? `Because you listen to ${matched}`
        : singers.some((n) => follows.has(artistSlug(n))) ? `From ${singers.find((n) => follows.has(artistSlug(n)))}, who you follow`
        : track.mood === topMood ? `More ${track.mood.toLowerCase()} songs for you`
        : "Picked for your taste";
      return { track, reason, score };
    })
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map(({ track, reason }) => ({ track, reason }));
}

export type ForYou = {
  /** The last (up to) 5 distinct songs the user played, newest first. */
  seeds: Track[];
  picks: Recommendation[];
  topMoods: string[];
  topArtists: string[];
};

/**
 * "For You" auto-playlist: built only from the last 5 played songs.
 * Each seed votes for its artist (strong) and mood/genre (medium),
 * newest seed weighing most, so the mix follows what the user is
 * listening to right now and reshuffles as their last 5 change.
 * Seed songs themselves are excluded; no history -> trending picks.
 */
export function forYouPlaylist(
  tracks: Track[],
  history: { id: string; at: number }[],
  limit = 20
): ForYou {
  const byId = new Map(tracks.map((t) => [String(t.id), t]));
  const seeds: Track[] = [];
  for (const h of history) {
    const t = byId.get(String(h.id));
    if (t && !seeds.some((s) => String(s.id) === String(t.id))) seeds.push(t);
    if (seeds.length >= 5) break;
  }
  if (!seeds.length) {
    return {
      seeds,
      picks: tracks.slice(0, limit).map((track) => ({ track, reason: "Trending on Wavvy" })),
      topMoods: [],
      topArtists: [],
    };
  }
  const artistScore = new Map<string, number>();
  const moodScore = new Map<string, number>();
  const seedByArtist = new Map<string, Track>();
  const nameBySlug = new Map<string, string>();
  const seedByMood = new Map<string, Track>();
  seeds.forEach((s, i) => {
    const w = 5 - i; // newest seed counts most
    splitArtists(s.artist).forEach((n) => {
      const slug = artistSlug(n);
      artistScore.set(slug, (artistScore.get(slug) || 0) + w * 3);
      if (!seedByArtist.has(slug)) seedByArtist.set(slug, s);
      if (!nameBySlug.has(slug)) nameBySlug.set(slug, n);
    });
    moodScore.set(s.mood, (moodScore.get(s.mood) || 0) + w * 2);
    if (!seedByMood.has(s.mood)) seedByMood.set(s.mood, s);
  });
  const seedIds = new Set(seeds.map((s) => String(s.id)));
  const picks = tracks
    .filter((t) => !seedIds.has(String(t.id)))
    .map((track, idx) => {
      const singers = splitArtists(track.artist);
      const a = Math.max(0, ...singers.map((n) => artistScore.get(artistSlug(n)) || 0));
      const matched = singers.find((n) => (artistScore.get(artistSlug(n)) || 0) === a) || track.artist;
      const m = moodScore.get(track.mood) || 0;
      const score = a + m - idx * 0.01;
      const reason =
        a > 0
          ? `More from ${matched} — like “${seedByArtist.get(artistSlug(matched))?.title}”`
          : m > 0
            ? `${track.mood} like “${seedByMood.get(track.mood)?.title}”`
            : "A fresh pick beside your recent songs";
      return { track, reason, score };
    })
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map(({ track, reason }) => ({ track, reason }));
  const top = (map: Map<string, number>, name: (k: string) => string) =>
    [...map.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => name(k));
  return {
    seeds,
    picks,
    topMoods: top(moodScore, (k) => k),
    topArtists: top(artistScore, (slug) => nameBySlug.get(slug) || slug),
  };
}
