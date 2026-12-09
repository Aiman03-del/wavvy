import type { Track } from "@/lib/tracks";
import { artistSlug } from "@/lib/artistName";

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
    artistScore.set(artistSlug(t.artist), (artistScore.get(artistSlug(t.artist)) || 0) + w * 2);
    moodScore.set(t.mood, (moodScore.get(t.mood) || 0) + w);
  });
  liked.forEach((id) => {
    const t = byId.get(String(id));
    if (!t) return;
    artistScore.set(artistSlug(t.artist), (artistScore.get(artistSlug(t.artist)) || 0) + 6);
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
      const a = artistScore.get(artistSlug(track.artist)) || 0;
      const m = moodScore.get(track.mood) || 0;
      const score = a * 2 + m + (played.has(String(track.id)) ? -4 : 2) - idx * 0.01;
      const reason =
        a >= 8 ? `Because you listen to ${track.artist}`
        : follows.has(artistSlug(track.artist)) ? `From ${track.artist}, who you follow`
        : track.mood === topMood ? `More ${track.mood.toLowerCase()} songs for you`
        : "Picked for your taste";
      return { track, reason, score };
    })
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map(({ track, reason }) => ({ track, reason }));
}
