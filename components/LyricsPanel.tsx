"use client";

/**
 * Synced lyrics panel: highlight follows playback, auto-scrolls to the
 * active line, click a line to seek. Timed lines ([mm:ss]) use their
 * timestamps; untimed lines spread evenly across the song duration.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { lyricStart, type Track } from "@/lib/tracks";
import { songPath } from "@/lib/seo";
import Cover from "@/components/Cover";
import LyricsEditor from "@/components/LyricsEditor";
import { useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";

export default function LyricsPanel({ song }: { song?: Track } = {}) {
  const player = usePlayer();
  const { tracks, track: currentTrack, playTrack, toggle, user, ensureLyrics } = useLibrary();
  // On a song details page the panel is pinned to that song; on the
  // standalone /lyrics route it follows whatever is playing.
  const track = song ?? currentTrack;
  const isCurrent = Boolean(player.current && String(player.current.id) === String(track.id));
  const { playing, time, duration } = player;
  const lyricsRef = useRef<HTMLDivElement>(null);

  const lineStart = useCallback(
    (i: number) => {
      if (track.lyricTimes?.[i] != null) return track.lyricTimes[i];
      const total = duration > 0 ? duration : track.durationSec || 0;
      const n = Math.max(track.lyrics.length, 1);
      if (total > 0) return Math.min(total - 1, 2 + ((total - 4) * i) / n);
      return lyricStart(i);
    },
    [track, duration]
  );

  // Only a hook line stored? Pull synced lyrics from LRCLIB (cached).
  useEffect(() => { ensureLyrics(track); }, [track, ensureLyrics]);

  const activeLine = useMemo(() => {
    if (!isCurrent) return -1;
    let active = -1;
    track.lyrics.forEach((_, i) => {
      if (time >= lineStart(i)) active = i;
    });
    return active;
  }, [time, track, lineStart, isCurrent]);

  useEffect(() => {
    const box = lyricsRef.current;
    if (!box) return;
    if (activeLine < 0) {
      box.scrollTo({ top: 0 });
      return;
    }
    const el = box.querySelector<HTMLElement>(`[data-lyric-line="${activeLine}"]`);
    if (!el) return;
    box.scrollTo({
      top: el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2,
      behavior: "smooth",
    });
  }, [activeLine, track.id]);

  return (
    <div
      className="overflow-hidden rounded-lg"
      style={{ background: "color-mix(in srgb, var(--accent) 24%, var(--bg-deep))" }}
    >
      <div className="grid md:grid-cols-[300px_1fr]">
        <div className="p-5 sm:p-6">
          <Link prefetch={false} href={track.id !== "empty" ? songPath(track) : "/trending"} aria-label={`Open ${track.title}`} className="block w-fit">
            <Cover track={track} className="aspect-square w-full max-w-[220px] rounded-md" letterClass="text-xl" />
          </Link>
          <Link prefetch={false} href={track.id !== "empty" ? songPath(track) : "/trending"} className="mt-4 block truncate text-lg font-bold text-white hover:underline">{track.title}</Link>
          <p className="truncate text-sm text-white/70">
            {track.artist} · {track.album}
          </p>
          <button
            onClick={() => {
              if (isCurrent) toggle();
              else {
                const i = tracks.findIndex((t) => String(t.id) === String(track.id));
                if (i >= 0) playTrack(tracks, i);
              }
            }}
            className="btn-press mt-4 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black hover:bg-white/90"
          >
            {isCurrent && playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            {isCurrent && playing ? "Pause" : "Play"}
          </button>
          <p className="mt-4 text-[13px] leading-relaxed text-white/60">
            Lines highlight as they are sung. Tap any line to jump to that part of the song.
          </p>
          <div className="mt-5">{track.id !== "empty" && <LyricsEditor track={track} />}</div>
        </div>
        <div className="relative min-w-0">
          <div
            ref={lyricsRef}
            className="no-scrollbar relative h-[420px] overflow-y-auto px-5 py-24 sm:h-[520px] sm:px-8"
          >
            {track.lyrics.length === 0 && (
              <div className="py-2">
                <p className="text-2xl font-bold text-white/70">{track.title}</p>
                <p className="mt-3 max-w-md text-[15px] font-medium leading-relaxed text-white/50">
                  Lyrics are not added for this song yet.{" "}
                  <Link href="/agent" className="text-white underline">
                    Ask Wavvy AI
                  </Link>{" "}
                  for the song and its lyrics will appear here in sync.
                </p>
              </div>
            )}
            {(user ? track.lyrics : track.lyrics.slice(0, 4)).map((line, i) => (
              <p
                key={`${track.id}-${i}`}
                data-lyric-line={i}
                onClick={() => {
                  const target = lineStart(i);
                  if (!isCurrent) {
                    const idx = tracks.findIndex((t) => String(t.id) === String(track.id));
                    if (idx >= 0) playTrack(tracks, idx);
                    setTimeout(() => player.seek(target), 900);
                  } else {
                    player.seek(target);
                    if (!playing) player.toggle();
                  }
                }}
                className={`cursor-pointer py-1.5 text-[24px] font-bold leading-snug tracking-tight transition-colors duration-300 sm:text-[28px] ${
                  i === activeLine
                    ? "text-white"
                    : i < activeLine
                      ? "text-white/40"
                      : "text-white/55 hover:text-white/85"
                }`}
              >
                {line}
              </p>
            ))}
            {!user && track.lyrics.length > 4 && (
              <div className="py-6">
                <p className="text-lg font-bold text-white/70">Full lyrics are for members</p>
                <p className="mt-2 max-w-md text-[15px] font-medium leading-relaxed text-white/50">
                  Listening is unlimited for everyone. Log in to see the full synced lyrics.
                </p>
                <Link
                  href={`/login?next=${encodeURIComponent(song ? `${songPath(song)}#lyrics` : "/lyrics")}`}
                  className="btn-press mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black hover:bg-white/90"
                >
                  Log in for full lyrics
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
