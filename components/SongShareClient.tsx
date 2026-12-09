"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { Play, Pause } from "lucide-react";
import AppShell from "@/components/AppShell";
import Cover from "@/components/Cover";
import ShareButton from "@/components/ShareButton";
import { useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";
import { songSlug } from "@/lib/seo";

/** Pretty /song/<slug> landing: loads the song into the player. */
export default function SongShareClient({ slug, title, artist, thumbnail }: {
  slug: string; title: string; artist: string; thumbnail?: string;
}) {
  const { tracks, playTrack } = useLibrary();
  const player = usePlayer();
  const handled = useRef(false);
  const idx = tracks.findIndex((t) => songSlug(t.title, t.id) === slug);
  const track = idx >= 0 ? tracks[idx] : null;
  const isCurrent = Boolean(track && player.current && String(player.current.id) === String(track.id));

  useEffect(() => {
    if (handled.current || idx < 0) return;
    handled.current = true;
    playTrack(tracks, idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-10 text-center">
        <div className="mx-auto w-56 overflow-hidden rounded-xl border border-[#22405f]">
          {track ? <Cover track={track} className="aspect-video w-full" letterClass="text-lg" /> : thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumbnail} alt={title} className="aspect-video w-full object-cover" />
          ) : null}
        </div>
        <h1 className="font-display mt-6 text-3xl font-semibold text-white">{title}</h1>
        <p className="mt-2 text-[#a8bed8]">{artist} · on Wavvy</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => (isCurrent ? player.toggle() : idx >= 0 && playTrack(tracks, idx))}
            className="flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-black"
          >
            {isCurrent && player.playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            {isCurrent && player.playing ? "Pause" : "Play song"}
          </button>
          {track && <ShareButton pill track={track} />}
        </div>
        <p className="mt-8 text-sm text-[#7d97b5]">
          More like this on <Link href="/trending" className="underline">Trending</Link> ·{" "}
          <Link href="/" className="underline">Wavvy home</Link>
        </p>
      </div>
    </AppShell>
  );
}
