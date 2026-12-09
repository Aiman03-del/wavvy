import type { Track } from "@/lib/tracks";

/**
 * A song stored by the custom backend (Next.js API routes + Vercel Blob).
 * Uploaded songs are served to every visitor, not just this browser.
 */
export type StoredTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  mood: string;
  lyrics: string[];
  /** Optional per-line start times in seconds (same length as lyrics). */
  lyricTimes?: number[];
  audioUrl: string;
  coverUrl?: string;
  createdAt: number;
  addedBy?: { id: string; name: string; email?: string };
  lyricsBy?: string;
};

const MOOD_GRADIENTS: Record<string, { gradient: string; glow: string }> = {
  Chill: { gradient: "linear-gradient(135deg,#1d4ed8 0%,#0ea5e9 55%,#67e8f9 100%)", glow: "rgba(56,150,255,.45)" },
  Happy: { gradient: "linear-gradient(135deg,#f59e0b 0%,#f97316 55%,#ef4444 100%)", glow: "rgba(249,140,40,.45)" },
  Sad: { gradient: "linear-gradient(135deg,#6366f1 0%,#8b5cf6 55%,#d946ef 100%)", glow: "rgba(150,100,255,.45)" },
  Party: { gradient: "linear-gradient(135deg,#ec4899 0%,#f43f5e 55%,#fb923c 100%)", glow: "rgba(244,80,140,.45)" },
  Focus: { gradient: "linear-gradient(135deg,#0f766e 0%,#14b8a6 55%,#5eead4 100%)", glow: "rgba(20,200,180,.4)" },
};

/** Convert a backend track into a playable player Track. */
export function storedToTrack(song: StoredTrack): Track {
  const art = MOOD_GRADIENTS[song.mood] || MOOD_GRADIENTS.Chill;
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album || "Uploaded",
    mood: song.mood,
    plays: "New",
    src: song.audioUrl,
    cover: song.coverUrl,
    gradient: art.gradient,
    glow: art.glow,
    lyrics: song.lyrics || [],
    lyricTimes: song.lyricTimes,
    uploaded: true,
    addedAt: song.createdAt || 0,
  };
}

/**
 * Parse lyrics textarea: one line per row. A line may start with a
 * timestamp like [0:12] or [1:05.5] for exact sync; untimed lines are
 * spread evenly across the song by the player.
 */
export function parseLyrics(raw: string): { lyrics: string[]; lyricTimes?: number[] } {
  const lyrics: string[] = [];
  const times: number[] = [];
  let anyTimed = false;
  for (const row of raw.split(/\r?\n/)) {
    const line = row.trim();
    if (!line) continue;
    const m = line.match(/^\[(\d+):(\d{1,2}(?:\.\d+)?)\]\s*(.*)$/);
    if (m) {
      anyTimed = true;
      times.push(Number(m[1]) * 60 + Number(m[2]));
      lyrics.push(m[3] || "♪");
    } else {
      times.push(-1);
      lyrics.push(line);
    }
  }
  if (!anyTimed) return { lyrics };
  // Interpolate untimed lines linearly between their timed neighbours
  // (5s per line past the last timestamp / before the first).
  for (let i = 0; i < times.length; i++) {
    if (times[i] >= 0) continue;
    let prevIdx = -1;
    for (let j = i - 1; j >= 0; j--) if (times[j] >= 0) { prevIdx = j; break; }
    let nextIdx = -1;
    for (let j = i + 1; j < times.length; j++) if (times[j] >= 0) { nextIdx = j; break; }
    if (prevIdx >= 0 && nextIdx >= 0) {
      const span = nextIdx - prevIdx;
      times[i] = times[prevIdx] + ((times[nextIdx] - times[prevIdx]) * (i - prevIdx)) / span;
    } else if (prevIdx >= 0) {
      times[i] = times[prevIdx] + 5 * (i - prevIdx);
    } else if (nextIdx >= 0) {
      times[i] = Math.max(0, times[nextIdx] - 5 * (nextIdx - i));
    } else {
      times[i] = i * 5;
    }
  }
  // Keep lines in time order even if timestamps were typed out of order.
  const order = lyrics.map((_, i) => i).sort((a, b) => times[a] - times[b]);
  return {
    lyrics: order.map((i) => lyrics[i]),
    lyricTimes: order.map((i) => times[i]),
  };
}
