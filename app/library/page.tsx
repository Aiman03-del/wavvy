"use client";

/** Library: my playlists, liked songs, followed artists, history.
 *  Listening is free for everyone; these collections need an account. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, Heart, History, ListMusic, Plus, Users } from "lucide-react";
import { offlineIds } from "@/lib/offline";
import { slugify } from "@/lib/artists";
import AppShell from "@/components/AppShell";
import TrackRow, { TrackTableHead } from "@/components/TrackRow";
import { useLibrary } from "@/components/Library";

export default function Page() {
  const { tracks, user, myPlaylists, createPlaylist, liked, follows, artists, history } =
    useLibrary();
  const likedTracks = tracks.filter((t) => liked.has(t.id));
  const historyTracks = history
    .map((h) => tracks.find((t) => String(t.id) === h.id))
    .filter(Boolean) as typeof tracks;
  const followedArtists = artists.filter((a) => follows.has(slugify(a.name)));
  const [offlineSet, setOfflineSet] = useState<Set<string>>(new Set());
  useEffect(() => {
    const load = () => setOfflineSet(offlineIds());
    load();
    window.addEventListener("wavvy:offline-changed", load);
    return () => window.removeEventListener("wavvy:offline-changed", load);
  }, []);
  const offlineTracks = tracks.filter((t) => offlineSet.has(String(t.id)));
  const offlineSection = (
    <>
      <h2 data-reveal className="mt-12 flex items-center gap-2 text-[22px] font-bold tracking-tight text-white">
        <Download className="h-6 w-6" /> Downloaded for offline
      </h2>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-[color:var(--muted)]">
        Uploaded songs can be downloaded with the download button and play
        with no internet. YouTube songs can&apos;t be downloaded or cached
        (YouTube&apos;s rules) — they always need a connection.
      </p>
      <div data-reveal className="mt-4">
        {offlineTracks.length ? (
          <>
            <TrackTableHead />
            <div className="pt-2">
              {offlineTracks.map((t, i) => (
                <TrackRow key={t.id} t={t} i={i} list={offlineTracks} />
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-[color:var(--muted)]">No offline downloads yet.</p>
        )}
      </div>
    </>
  );

  if (!user) {
    return (
      <AppShell>
        <section className="pt-2 sm:pt-4">
          <h1 data-fade className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Your Library
          </h1>
          <div data-reveal className="mt-8 max-w-lg rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-6">
            <p className="text-lg font-bold text-white">Log in to build your library</p>
            <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">
              Listening is unlimited without an account. Playlists, liked songs, artist
              follows and listening history need a free Wavvy account.
            </p>
            <div className="mt-5 flex gap-3">
              <Link href="/login?next=/library" className="btn-press rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black hover:bg-white/90">
                Log in
              </Link>
              <Link href="/register?next=/library" className="rounded-full border border-[color:var(--border-strong)] px-5 py-2.5 text-sm font-semibold text-white hover:border-[color:var(--accent2)]">
                Sign up free
              </Link>
            </div>
          </div>
          {offlineSection}
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="pt-2 sm:pt-4">
        <div data-fade className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">Your Library</h1>
            <p className="mt-1 text-sm text-[color:var(--muted)]">{user.name}&apos;s playlists, likes and history.</p>
          </div>
          <button
            onClick={() => createPlaylist()}
            className="btn-press flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-black hover:bg-white/90"
          >
            <Plus className="h-4 w-4" /> New playlist
          </button>
        </div>

        <h2 data-reveal className="mt-10 flex items-center gap-2 text-[22px] font-bold tracking-tight text-white">
          <ListMusic className="h-6 w-6" /> My playlists
        </h2>
        {myPlaylists.length ? (
          <div data-reveal className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {myPlaylists.map((p) => (
              <Link key={p.id} href={`/playlist/${p.id}`} className="group rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] p-3 transition-colors hover:bg-[var(--surface)]">
                <span className="grid aspect-video w-full place-items-center rounded-sm bg-[var(--surface-3)]">
                  <ListMusic className="h-12 w-12 text-[color:var(--muted)]" />
                </span>
                <span className="mt-3 block truncate text-[15px] font-semibold text-white">{p.name}</span>
                <span className="mt-1 block text-[13px] text-[color:var(--muted)]">Playlist · {p.songIds.length} songs</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[color:var(--muted)]">No playlists yet — create your first one.</p>
        )}

        {offlineSection}

        <h2 data-reveal className="mt-12 flex items-center gap-2 text-[22px] font-bold tracking-tight text-white">
          <Heart className="h-6 w-6" /> Liked songs
        </h2>
        <div data-reveal className="mt-4">
          {likedTracks.length ? (
            <>
              <TrackTableHead />
              <div className="pt-2">
                {likedTracks.map((t, i) => (
                  <TrackRow key={t.id} t={t} i={i} list={likedTracks} />
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-[color:var(--muted)]">Tap the heart on any song to save it here.</p>
          )}
        </div>

        <h2 data-reveal className="mt-12 flex items-center gap-2 text-[22px] font-bold tracking-tight text-white">
          <Users className="h-6 w-6" /> Followed artists
        </h2>
        {followedArtists.length ? (
          <div data-reveal className="mt-4 flex flex-wrap gap-2">
            {followedArtists.map((a) => (
              <Link
                key={a.name}
                href={`/artist/${slugify(a.name)}`}
                className="rounded-full bg-[var(--surface)] px-4 py-2 text-sm font-medium text-white hover:bg-white/[0.14]"
              >
                {a.name}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[color:var(--muted)]">
            Follow artists from the{" "}
            <Link href="/artists" className="text-white underline">Artists page</Link>.
          </p>
        )}

        <h2 data-reveal className="mt-12 flex items-center gap-2 text-[22px] font-bold tracking-tight text-white">
          <History className="h-6 w-6" /> Listening history
        </h2>
        <div data-reveal className="mt-4 pb-10">
          {historyTracks.length ? (
            <>
              <TrackTableHead />
              <div className="pt-2">
                {historyTracks.map((t, i) => (
                  <TrackRow key={`${t.id}-${i}`} t={t} i={i} list={historyTracks} />
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-[color:var(--muted)]">Songs you play will show up here.</p>
          )}
        </div>
      </section>
    </AppShell>
  );
}
