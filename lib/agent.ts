export type VideoResult = {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
  duration?: number; // seconds
  live?: boolean;
};

export type SongRequest = VideoResult & {
  id: string;
  query: string;
  source: "search" | "link";
  status: "approved" | "rejected";
  /** Canonical performing artist (one profile per singer). */
  artist?: string;
  /** Admin edited the artist by hand — never auto-overwrite it. */
  artistManual?: boolean;
  reason: string;
  /** Mood tag (Chill/Happy/Sad/Party/Focus), set when seeded or in admin. */
  mood?: string;
  /** Short hook line / lyrics text, editable in admin. */
  lyrics?: string;
  lyricsBy?: string;
  createdAt: number;
  /** Who added this song (email/id only sent to admin). */
  addedBy?: { id: string; name: string; email?: string };
};

const NOT_SONG = [
  "podcast", "gameplay", "walkthrough", "let's play", "lets play", "tutorial",
  "how to", "lecture", "interview", "full movie", "movie trailer", "official trailer",
  "news", "breaking", "vlog", "reaction", "review", "unboxing", "course",
  "documentary", "sermon", "speech", "press conference", "live stream",
  "livestream", "stream highlights", "episode", "ep.", "compilation of",
  "funny moments", "minecraft", "fortnite", "gta", "roblox", "speedrun",
  "asmr", "meditation", "sleep sounds", "rain sounds", "white noise",
  "audiobook", "explained", "analysis", "theory", "top 10", "ranking",
];

const SONG_SIGNALS = [
  "official audio", "official music video", "official video", "lyrics",
  "lyric video", "audio", "song", "music", "remix", "cover", "ost",
  "soundtrack", "feat.", "ft.", "vevo", "records", "topic", "visualizer",
  "mv", "m/v", "single", "album", "unplugged", "acoustic", "live at",
  "performance", "concert",
];

/**
 * Auto-approval judge: is this video a song?
 * Duration 1–10 minutes, no non-music keywords, music signals boost.
 */
export function judgeSong(v: VideoResult): { status: "approved" | "rejected"; reason: string } {
  const text = `${v.title} ${v.channel}`.toLowerCase();
  if (v.live) {
    return { status: "rejected", reason: "It's a live stream, not a song." };
  }
  const bad = NOT_SONG.find((k) => text.includes(k));
  const signals = SONG_SIGNALS.filter((k) => text.includes(k));
  if (bad && signals.length === 0) {
    return { status: "rejected", reason: `Looks like ${bad} content, not a song.` };
  }
  if (v.duration != null) {
    if (v.duration < 50) {
      return { status: "rejected", reason: "Too short to be a full song (under 1 minute)." };
    }
    if (v.duration > 630) {
      return {
        status: "rejected",
        reason: `Too long for a song (${Math.round(v.duration / 60)} min) — likely a podcast, mix or long video.`,
      };
    }
  }
  if (bad && signals.length > 0) {
    return {
      status: "approved",
      reason: `Music signals found (${signals.slice(0, 2).join(", ")}) and length fits a song.`,
    };
  }
  if (signals.length > 0) {
    return {
      status: "approved",
      reason: `Recognised as a song (${signals.slice(0, 2).join(", ")}).`,
    };
  }
  if (v.duration != null) {
    return { status: "approved", reason: "Length fits a song and no non-music signals found." };
  }
  return { status: "approved", reason: "No non-music signals found; approved as a song request." };
}

export function parseYouTubeId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s) && !s.includes(" ")) return s;
  try {
    const u = new URL(s);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.slice(1, 12);
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes("youtube.com") || u.hostname.includes("youtube-nocookie.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {}
  return null;
}
