"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { songPath } from "@/lib/seo";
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
        className="grid h-11 w-11 place-items-center rounded-full"
      >
        <Heart
          className={`h-[18px] w-[18px] ${
            isLiked ? "fill-[color:var(--accent2)] text-[color:var(--accent2)]" : "text-[color:var(--muted)] hover:text-white"
          }`}
        />
      </button>
      <span className="relative">
        <button
          onClick={() => setMenuTrack(menuTrack?.id === t.id ? null : t)}
          aria-label={`Add ${t.title} to a playlist`}
          aria-haspopup="menu"
          aria-expanded={menuTrack?.id === t.id}
          className="grid h-11 w-11 place-items-center rounded-full text-[color:var(--muted)] hover:text-white"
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
      className={`group grid grid-cols-[18px_minmax(0,1fr)_44px_auto] items-center gap-2 rounded-md border border-[color:var(--border)] bg-[var(--surface)] px-3 py-2.5 my-1.5 sm:grid-cols-[20px_minmax(0,1fr)_minmax(0,0.75fr)_56px_32px_44px_auto] sm:gap-3 sm:px-4 ${
        isCurrent ? "!bg-[var(--surface-hover)] !border-[color:var(--accent)]" : "hover:bg-[var(--surface-hover)]"
      }`}
    >
      <span className="relative flex h-5 w-5 items-center justify-center text-sm text-[color:var(--muted)]">
        {isCurrent && playing ? <EqBars className="h-3.5" /> : <span className="tabular-nums">{i + 1}</span>}
      </span>
      {/* Cover + title open the song details page; the round button plays. */}
      <div className="flex min-w-0 items-center gap-3">
        <Link prefetch={false} href={songPath(t)} aria-label={`Open ${t.title} by ${t.artist}`} className="shrink-0">
          <Cover track={t} className="aspect-video h-10 shrink-0 rounded-sm" letterClass="hidden" />
        </Link>
        <span className="min-w-0">
          <Link prefetch={false} href={songPath(t)} className="block whitespace-normal break-words text-[15px] font-medium leading-snug hover:underline" style={{ color: isCurrent ? "var(--accent2)" : "#fff" }}>
            {t.title}
            {t.uploaded && (
              <span className="ml-2 rounded-sm bg-white/15 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-white">Uploaded</span>
            )}
            {offline && (
              <span className="ml-2 rounded-sm px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wide text-black" style={{ background: "var(--accent)" }}>Offline</span>
            )}
          </Link>
          <span className="block whitespace-normal break-words text-[13px] leading-snug text-[color:var(--muted)]">{t.artist}</span>
        </span>
      </div>
      <p className="hidden truncate text-sm text-[color:var(--muted)] sm:block">{t.album}</p>
      <p className="hidden text-right text-sm tabular-nums text-[color:var(--muted)] sm:block">{t.plays}</p>
      {downloadable ? (
        <button
          onClick={toggleOffline}
          disabled={busy}
          aria-label={offline ? `Remove offline download of ${t.title}` : `Download ${t.title} for offline listening`}
          title={offline ? "Downloaded — tap to remove" : "Download for offline"}
          className="hidden justify-self-center p-1 sm:block"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin text-[color:var(--muted)]" /> : offline ? <Check className="h-4 w-4" style={{ color: "var(--accent2)" }} /> : <Download className="h-4 w-4 text-[color:var(--muted)] hover:text-white" />}
        </button>
      ) : (
        <span aria-hidden className="hidden sm:block" />
      )}
      <button
        onClick={() => (isCurrent ? toggle() : playTrack(list, list.indexOf(t)))}
        aria-label={`${isCurrent && playing ? "Pause" : "Play"} ${t.title} by ${t.artist}`}
        title={isCurrent && playing ? "Pause" : "Play"}
        className="btn-press grid h-11 w-11 shrink-0 place-items-center justify-self-center rounded-full text-white"
        style={{ background: "var(--accent)" }}
      >
        {isCurrent && playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
      </button>
      <SongActions t={t} />
    </div>
  );
}

export function TrackTableHead() {
  return (
    <div className="hidden grid-cols-[20px_minmax(0,1fr)_minmax(0,0.75fr)_56px_32px_44px_auto] items-center gap-3 px-4 pb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--muted)] sm:grid">
      <span className="text-center">#</span>
      <span>Title</span>
      <span>Album</span>
      <span className="text-right">Time</span>
      <span />
      <span />
      <span className="w-[88px]" />
    </div>
  );
}
