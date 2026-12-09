"use client";

import { useEffect, useState } from "react";
import { Check, Download, Heart, ListPlus, Loader2, Pause, Play } from "lucide-react";
import type { Track } from "@/lib/tracks";
import Cover, { EqBars } from "@/components/Cover";
import { PlaylistMenu, useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";
import { canDownloadOffline, downloadOffline, isDownloaded, removeOffline } from "@/lib/offline";

/**
 * Like (heart) + add-to-playlist buttons. Always visible — never
 * hover-only, so they are reachable on mobile too.
 */
export function SongActions({ t, className = "" }: { t: Track; className?: string }) {
  const { liked, toggleLike, menuTrack, setMenuTrack } = useLibrary();
  const isLiked = liked.has(t.id);
  return (
    <span className={`flex shrink-0 items-center gap-0.5 ${className}`}>
      <button
        onClick={() => toggleLike(t.id)}
        aria-label={isLiked ? `Unlike ${t.title}` : `Like ${t.title}`}
        aria-pressed={isLiked}
        className="grid h-8 w-8 place-items-center rounded-full"
      >
        <Heart
          className={`h-[18px] w-[18px] ${
            isLiked ? "fill-[var(--accent2)] text-[var(--accent2)]" : "text-[#a8bed8] hover:text-white"
          }`}
        />
      </button>
      <span className="relative">
        <button
          onClick={() => setMenuTrack(menuTrack?.id === t.id ? null : t)}
          aria-label={`Add ${t.title} to a playlist`}
          aria-haspopup="menu"
          aria-expanded={menuTrack?.id === t.id}
          className="grid h-8 w-8 place-items-center rounded-full text-[#a8bed8] hover:text-white"
        >
          <ListPlus className="h-5 w-5" />
        </button>
        {menuTrack?.id === t.id && <PlaylistMenu song={t} />}
      </span>
    </span>
  );
}

/** One song row in a track table. `list` is the queue it plays from. */
export default function TrackRow({ t, i, list }: { t: Track; i: number; list: Track[] }) {
  const player = usePlayer();
  const { track, playTrack, toggle, showNotice, showError } = useLibrary();
  const isCurrent = t.id === track.id && Boolean(player.current);
  const playing = player.playing;
  const downloadable = canDownloadOffline(t);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!downloadable) return;
    let live = true;
    const check = () => isDownloaded(t).then((v) => { if (live) setOffline(v); });
    check();
    window.addEventListener("wavvy:offline-changed", check);
    return () => { live = false; window.removeEventListener("wavvy:offline-changed", check); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downloadable, t.id, t.src]);
  const toggleOffline = async () => {
    setBusy(true);
    try {
      if (offline) { await removeOffline(t); setOffline(false); showNotice(`Removed offline download — ${t.title}`); }
      else { await downloadOffline(t); setOffline(true); showNotice(`Downloaded for offline — ${t.title}`); }
    } catch (e) {
      showError(e instanceof Error ? e.message : "Offline download failed.");
    } finally { setBusy(false); }
  };
  return (
    <div
      className={`group grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-md border border-[#22405f] bg-[#10263f] px-3 py-2.5 my-1.5 sm:grid-cols-[20px_minmax(0,1fr)_minmax(0,0.75fr)_56px_32px_auto] sm:gap-3 sm:px-4 ${
        isCurrent ? "!bg-[#14304d] !border-[var(--accent)]" : "hover:bg-[#14304d]"
      }`}
    >
      <span className="relative flex h-5 w-5 items-center justify-center text-sm text-[#a8bed8]">
        {isCurrent && playing ? (
          <EqBars className="h-3.5" />
        ) : (
          <>
            <span className="tabular-nums group-hover:opacity-0">{i + 1}</span>
            <button
              onClick={() => (isCurrent ? toggle() : playTrack(list, list.indexOf(t)))}
              aria-label={`${isCurrent && playing ? "Pause" : "Play"} ${t.title}`}
              className="absolute inset-0 grid place-items-center text-white opacity-0 group-hover:opacity-100"
            >
              {isCurrent && playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            </button>
          </>
        )}
      </span>
      <button
        onClick={() => (isCurrent ? toggle() : playTrack(list, list.indexOf(t)))}
        aria-label={`${isCurrent && playing ? "Pause" : "Play"} ${t.title} by ${t.artist}`}
        className="flex min-w-0 items-center gap-3 text-left"
      >
        <Cover track={t} className="aspect-video h-10 shrink-0 rounded-sm" letterClass="hidden" />
        <span className="min-w-0">
          <span className="block whitespace-normal break-words text-[15px] font-medium leading-snug" style={{ color: isCurrent ? "var(--accent2)" : "#fff" }}>
            {t.title}
            {t.uploaded && (
              <span className="ml-2 rounded-sm bg-white/15 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-white">Uploaded</span>
            )}
            {offline && (
              <span className="ml-2 rounded-sm px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-black" style={{ background: "var(--accent)" }}>Offline</span>
            )}
          </span>
          <span className="block whitespace-normal break-words text-[13px] leading-snug text-[#a8bed8]">{t.artist}</span>
        </span>
      </button>
      <p className="hidden truncate text-sm text-[#a8bed8] sm:block">{t.album}</p>
      <p className="hidden text-right text-sm tabular-nums text-[#a8bed8] sm:block">{t.plays}</p>
      {downloadable ? (
        <button
          onClick={toggleOffline}
          disabled={busy}
          aria-label={offline ? `Remove offline download of ${t.title}` : `Download ${t.title} for offline listening`}
          title={offline ? "Downloaded — tap to remove" : "Download for offline"}
          className="hidden justify-self-center p-1 sm:block"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin text-[#a8bed8]" /> : offline ? <Check className="h-4 w-4" style={{ color: "var(--accent2)" }} /> : <Download className="h-4 w-4 text-[#a8bed8] hover:text-white" />}
        </button>
      ) : (
        <span aria-hidden className="hidden sm:block" />
      )}
      <SongActions t={t} />
    </div>
  );
}

export function TrackTableHead() {
  return (
    <div className="hidden grid-cols-[20px_minmax(0,1fr)_minmax(0,0.75fr)_56px_32px_auto] items-center gap-3 px-4 pb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#a8bed8] sm:grid">
      <span className="text-center">#</span>
      <span>Title</span>
      <span>Album</span>
      <span className="text-right">Time</span>
      <span />
      <span className="w-[68px]" />
    </div>
  );
}
