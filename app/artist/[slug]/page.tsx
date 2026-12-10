"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  BadgeCheck,
  ChevronLeft,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import type { SongRequest } from "@/lib/agent";
import type { StoredTrack } from "@/lib/db";
import {
  buildArtists,
  requestToArtistSong,
  uploadedToArtistSong,
  type ArtistSong,
} from "@/lib/artists";
import Cover, { EqBars } from "@/components/Cover";
import { songPath } from "@/lib/seo";
import { SongActions } from "@/components/TrackRow";
import ArtistPhoto from "@/components/ArtistPhoto";
import { PageLoading } from "@/components/LoadingScreen";
import type { ArtistPhotoOverrides } from "@/lib/artistPhotos";
import Logo from "@/components/Logo";
import { usePlayer } from "@/components/PlayerProvider";
import AppShell from "@/components/AppShell";
import { useLibrary } from "@/components/Library";

type SortKey = "latest" | "oldest" | "az" | "played";
const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
};

export default function ArtistPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [songs, setSongs] = useState<ArtistSong[] | null>(null);
  const [photoOverrides, setPhotoOverrides] = useState<ArtistPhotoOverrides>({});
  const [sort, setSort] = useState<SortKey>("latest");
  const player = usePlayer();
  const { playing, time, duration } = player;
  const queue = player.queue as ArtistSong[];
  const qi = player.queueIndex;
  const { follows, toggleFollow, user } = useLibrary();

  useEffect(() => {
    Promise.all([
      fetch("/api/tracks", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/requests", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/artists", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
    ]).then(([t, r, a]: [{ tracks?: StoredTrack[] }, { requests?: SongRequest[] }, { photos?: ArtistPhotoOverrides }]) => {
      setPhotoOverrides(a.photos || {});
      setSongs([
        ...(t.tracks || []).map(uploadedToArtistSong),
        ...(r.requests || [])
          .filter((x) => x.status === "approved")
          .map(requestToArtistSong),
      ]);
    });
  }, []);

  const artist = useMemo(
    () => (songs ? buildArtists(songs, photoOverrides).find((a) => a.slug === params.slug) : undefined),
    [songs, params.slug, photoOverrides]
  );

  // Old combined duet URLs (/artist/arijit-singh-and-shreya-ghoshal) no
  // longer exist — send them to the first singer's own profile.
  useEffect(() => {
    if (!songs || artist) return;
    const first = params.slug.split("-and-")[0];
    if (first && first !== params.slug && buildArtists(songs).some((a) => a.slug === first)) {
      router.replace(`/artist/${first}`);
    }
  }, [songs, artist, params.slug, router]);

  const playCounts = useMemo<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem("wavvy-plays") || "{}");
    } catch {
      return {};
    }
  }, [qi]);

  const sorted = useMemo(() => {
    const list = [...(artist?.songs || [])];
    switch (sort) {
      case "oldest":
        return list.sort((a, b) => a.addedAt - b.addedAt);
      case "az":
        return list.sort((a, b) => a.title.localeCompare(b.title));
      case "played":
        return list.sort(
          (a, b) => (playCounts[String(b.id)] || 0) - (playCounts[String(a.id)] || 0)
        );
      default:
        return list.sort((a, b) => b.addedAt - a.addedAt);
    }
  }, [artist, sort, playCounts]);

  // Current song is global: arriving here from home keeps it playing,
  // and the bar below shows it even if it belongs to another artist.
  const current = (player.current as ArtistSong | null) || undefined;
  const playAt = useCallback(
    (list: ArtistSong[], i: number) => player.playQueue(list, i),
    [player]
  );
  const next = player.next;
  const toggle = () => {
    if (!current) {
      if (sorted.length) playAt(sorted, 0);
      return;
    }
    player.toggle();
  };

  if (songs === null) {
    return <PageLoading />;
  }
  if (!artist) {
    return (
      <div className="min-h-screen bg-transparent px-6 py-16">
        <Logo />
        <h1 className="mt-10 text-3xl font-bold text-white">Artist not found</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          This profile is created automatically when the artist&apos;s first song is added.
        </p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black">
          Back to Wavvy
        </Link>
      </div>
    );
  }

  return (
    <AppShell>
    <div className="-mx-4 sm:-mx-6 lg:-mx-8">
      {/* banner */}
      <header className="relative overflow-hidden border-b border-[color:var(--border)]">
        <div className="absolute inset-0 bg-[var(--surface-2)]" />
                <div className="relative px-4 pb-8 pt-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="Back to Wavvy" className="grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white">
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <Logo markClass="h-8 w-12" textClass="text-[17px]" />
          </div>
          <div className="mt-14 flex flex-wrap items-end gap-5 sm:mt-20">
<ArtistPhoto name={artist.name} photo={artist.photo} className="w-44 shrink-0 rounded-md border border-[color:var(--border)] sm:w-56" initialsClass="text-5xl" />
            <div className="min-w-0 pb-1">
              <p className="flex items-center gap-1.5 text-sm font-medium text-white">
                <BadgeCheck className="h-4 w-4" style={{ color: "var(--accent2)" }} /> Verified Artist
              </p>
              <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
                {artist.name}
              </h1>
              <p className="mt-2 text-sm text-white/85">
                {artist.songs.length} {artist.songs.length === 1 ? "song" : "songs"} on Wavvy
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 py-5">
          <button
            onClick={() => (current ? toggle() : sorted.length && playAt(sorted, 0))}
            aria-label={playing ? "Pause" : "Play all"}
            className="btn-press grid h-14 w-14 place-items-center rounded-full text-white"
            style={{ background: "var(--accent)" }}
          >
            {playing ? <Pause className="h-6 w-6 fill-current" /> : <Play className="ml-0.5 h-6 w-6 fill-current" />}
          </button>
          <button
            onClick={() => {
              const shuffled = [...sorted].sort(() => Math.random() - 0.5);
              if (shuffled.length) playAt(shuffled, 0);
            }}
            className="flex items-center gap-2 rounded-full border border-[color:var(--border-strong)] px-4 py-2 text-sm font-semibold text-white hover:border-[color:var(--accent2)]"
          >
            <Shuffle className="h-4 w-4" /> Shuffle play
          </button>
          <button
            onClick={() => toggleFollow(artist.slug)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              follows.has(artist.slug)
                ? "bg-white text-black"
                : "border border-[color:var(--border-strong)] text-white hover:border-[color:var(--accent2)]"
            }`}
          >
            {follows.has(artist.slug) ? "Following" : user ? "Follow" : "Log in to follow"}
          </button>
          <label className="ml-auto flex items-center gap-2 text-sm text-[color:var(--muted)]">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="rounded-full border border-transparent bg-[var(--surface-hover)] px-3.5 py-2 text-sm font-medium text-white focus:border-[color:var(--accent2)] focus:outline-none"
            >
              <option value="latest">Latest first</option>
              <option value="oldest">Oldest first</option>
              <option value="az">A–Z</option>
              <option value="played">Most played</option>
            </select>
          </label>
        </div>

        <h2 className="text-[22px] font-bold tracking-tight text-white">Songs</h2>
        <div className="mt-3">
          {sorted.map((song, i) => {
            const isCurrent = current?.id === song.id;
            return (
              <div
                key={song.id}
                className={`group grid grid-cols-[20px_minmax(0,1fr)_36px_auto_auto] items-center gap-3 rounded-md px-3 py-2 sm:px-4 ${
                  isCurrent ? "bg-[var(--surface)]" : "hover:bg-[var(--surface)]"
                }`}
              >
                <span className="flex justify-center text-sm text-[color:var(--muted)]">
                  {isCurrent && playing ? <EqBars className="h-3.5" /> : i + 1}
                </span>
                <div className="flex min-w-0 items-center gap-3">
                  <Link prefetch={false} href={songPath(song)} aria-label={`Open ${song.title}`} className="shrink-0">
                    <Cover track={song} className="h-10 w-10" letterClass="hidden" />
                  </Link>
                  <span className="min-w-0">
                    <Link
                      prefetch={false}
                      href={songPath(song)}
                      className="block whitespace-normal break-words text-[15px] font-medium leading-snug hover:underline"
                      style={{ color: isCurrent ? "var(--accent2)" : "#fff" }}
                    >
                      {song.title}
                    </Link>
                    <span className="block truncate text-[13px] text-[color:var(--muted)]">
                      {song.mood}
                      {song.uploaded ? " · Uploaded" : ""}
                    </span>
                  </span>
                </div>
                <button
                  onClick={() => (isCurrent ? toggle() : playAt(sorted, i))}
                  aria-label={`${isCurrent && playing ? "Pause" : "Play"} ${song.title}`}
                  title={isCurrent && playing ? "Pause" : "Play"}
                  className="btn-press grid h-11 w-11 shrink-0 place-items-center justify-self-center rounded-full text-white"
                  style={{ background: "var(--accent)" }}
                >
                  {isCurrent && playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                </button>
                <span className="text-sm tabular-nums text-[color:var(--muted)]">
                  {song.durationSec ? fmt(song.durationSec) : ""}
                </span>
                <SongActions t={song} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </AppShell>
  );
}
