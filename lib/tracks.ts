export type Track = {
  id: number | string;
  title: string;
  artist: string;
  album: string;
  mood: string;
  plays: string;
  src: string;
  /** Optional cover image URL (uploaded songs). */
  cover?: string;
  gradient: string;
  glow: string;
  lyrics: string[];
  /** Optional per-line lyric start times in seconds (uploaded songs). */
  lyricTimes?: number[];
  /** True for songs added through the admin panel. */
  uploaded?: boolean;
  /** Set for requested songs: played audio-only via a hidden embed. */
  youtubeId?: string;
  durationSec?: number;
  /** When the song was added (epoch ms) — powers "Newest" sort. */
  addedAt?: number;
};

export const playlists = [
  { name: "Late Night Drive", mood: "Chill", count: 42, gradient: "#24507a" },
  { name: "Morning Energy", mood: "Happy", count: 35, gradient: "#8a6420" },
  { name: "Rainy Day Letters", mood: "Sad", count: 28, gradient: "#4b4470" },
  { name: "Club Pulse", mood: "Party", count: 51, gradient: "#7a3550" },
  { name: "Deep Work Flow", mood: "Focus", count: 64, gradient: "#256355" },
  { name: "Golden Sundays", mood: "Happy", count: 31, gradient: "#7a4a24" },
];

/** Start time (seconds) of lyric line i — 4s intro, then a line every 5s. */
export const lyricStart = (i: number) => 4 + i * 5;
