"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Heart, ListPlus, Mic2, Pause, Play } from "lucide-react";
import AppShell from "@/components/AppShell";
import Cover from "@/components/Cover";
import ShareButton from "@/components/ShareButton";
import LyricsEditor from "@/components/LyricsEditor";
import TrackRow from "@/components/TrackRow";
import { PlaylistMenu, fmt, useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";
import { slugify } from "@/lib/artists";
import { songSlug } from "@/lib/seo";

/**
 * Song details page (/song/<slug>): big cover, play / like / share /
 * add-to-playlist, synced-lyrics preview, related songs.
 * Share lives here only — not in rows or the mini player.
 */
export default function SongShareClient({ slug, title, artist, thumbnail }: {
  slug: string; title: string; artist: string; thumbnail?: string;
}) {
  const { tracks, playTrack, liked, toggleLike, menuTrack, setMenuTrack, ensureLyrics, user } = useLibrary();
  const player = usePlayer();
  const handled = useRef(false);
  const idx = tracks.findIndex((t) => songSlug(t.title, t.id) === slug);
  const track = idx >= 0 ? tracks[idx] : null;
  const isCurrent = Boolean(track && player.current && String(player.current.id) === String(track.id));
  const isLiked = track ? liked.has(track.id) : false;

  useEffect(() => {
    if (handled.current || idx < 0) return;
    handled.current = true;
    playTrack(tracks, idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  useEffect(() => {
    if (track) ensureLyrics(track);
  }, [track, ensureLyrics]);

  const related = track
    ? [
        ...tracks.filter((t) => t.id !== track.id && slugify(t.artist) === slugify(track.artist)),
        ...tracks.filter((t) => t.id !== track.id && slugify(t.artist) !== slugify(track.artist) && t.mood === track.mood),
      ].slice(0, 6)
    : [];
  const bigCover = (track?.cover || thumbnail || "").replace("mqdefault", "hqdefault");
  const previewLines = track ? (user ? track.lyrics.slice(0, 10) : track.lyrics.slice(0, 4)) : [];

  return (
    <AppShell>
      <section className="pt-2 sm:pt-4">
        <Link href="/trending" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#a8bed8] hover:text-white">
          <ArrowLeft className="h-4 w-4" /> All songs
        </Link>

        <div className="mt-5 grid items-start gap-8 border-b border-[#22405f] pb-10 lg:grid-cols-[minmax(0,560px)_1fr]">
          <div data-fade className="overflow-hidden rounded-lg border border-[#22405f] bg-[#0e2438]">
            {bigCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={bigCover} alt={`${title} — ${artist}`} className="aspect-video w-full object-contain" />
            ) : track ? (
              <Cover track={track} className="aspect-video w-full rounded-none" letterClass="text-2xl" />
            ) : (
              <div className="aspect-video w-full bg-[#10263f]" />
            )}
          </div>

          <div data-fade className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em]" style={{ color: "var(--accent2)" }}>
              Song {track?.mood ? `· ${track.mood}` : ""}
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
              {title}
            </h1>
            <p className="mt-3 text-base text-[#a8bed8]">
              by{" "}
              <Link href={`/artist/${slugify(artist)}`} className="font-semibold text-white underline-offset-4 hover:underline">
                {artist}
              </Link>
              {track?.album ? ` · ${track.album}` : ""}
            </p>
            {track?.durationSec ? (
              <p className="mt-2 flex items-center gap-1.5 text-sm tabular-nums text-[#7f97b5]">
                <Clock className="h-4 w-4" /> {fmt(track.durationSec)}
              </p>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => (isCurrent ? player.toggle() : idx >= 0 && playTrack(tracks, idx))}
                className="btn-press flex items-center gap-2 rounded-full px-7 py-3 font-bold text-white"
                style={{ background: "var(--accent)" }}
              >
                {isCurrent && player.playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
                {isCurrent && player.playing ? "Pause" : "Play song"}
              </button>
              {track && (
                <>
                  <button
                    onClick={() => toggleLike(track.id)}
                    aria-label={isLiked ? `Unlike ${title}` : `Like ${title}`}
                    aria-pressed={isLiked}
                    className="flex items-center gap-2 rounded-full border border-[#2c4f73] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#7fb6d4]"
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? "fill-[var(--accent2)] text-[var(--accent2)]" : ""}`} />
                    {isLiked ? "Liked" : "Like"}
                  </button>
                  <span className="relative">
                    <button
                      onClick={() => setMenuTrack(menuTrack?.id === track.id ? null : track)}
                      aria-haspopup="menu"
                      aria-expanded={menuTrack?.id === track.id}
                      className="flex items-center gap-2 rounded-full border border-[#2c4f73] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#7fb6d4]"
                    >
                      <ListPlus className="h-4 w-4" /> Add to playlist
                    </button>
                    {menuTrack?.id === track.id && <PlaylistMenu song={track} />}
                  </span>
                  <ShareButton pill track={track} className="!py-2.5" />
                </>
              )}
            </div>
          </div>
        </div>

        {/* Lyrics preview + add/edit */}
        <div data-reveal className="grid gap-10 border-b border-[#22405f] py-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-white">
              <Mic2 className="h-5 w-5" style={{ color: "var(--accent2)" }} /> Lyrics
            </h2>
            {previewLines.length ? (
              <>
                <div className="mt-4 space-y-1.5">
                  {previewLines.map((line, i) => (
                    <p key={i} className="text-[17px] font-medium leading-relaxed text-white/85">{line}</p>
                  ))}
                </div>
                <Link href="/lyrics" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4" style={{ color: "var(--accent2)" }}>
                  {user ? "Open synced lyrics" : "Log in for full synced lyrics"}
                </Link>
              </>
            ) : (
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#a8bed8]">
                No lyrics for this song yet. Know the words? Add them below and they will show here in sync for everyone.
              </p>
            )}
          </div>
          <div>{track && <LyricsEditor track={track} />}</div>
        </div>

        {/* Related songs */}
        {related.length > 0 && (
          <div data-reveal className="py-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.28em]" style={{ color: "var(--accent2)" }}>
              Keep listening
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-white">More like this</h2>
            <div className="mt-5">
              {related.map((t, i) => (
                <TrackRow key={t.id} t={t} i={i} list={related} />
              ))}
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
}
