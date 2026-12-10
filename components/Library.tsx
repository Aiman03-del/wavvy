"use client";

/**
 * Shared library state for every page: tracks (uploaded + requested),
 * user, playlists, liked songs, notices. Lives in the root layout next
 * to the persistent player, so navigating between routes never refetches
 * or loses state, and music keeps playing.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { lyricStart, type Track } from "@/lib/tracks";
import type { SongRequest } from "@/lib/agent";
import { parseLyrics, storedToTrack, type StoredTrack } from "@/lib/db";
import { canonicalArtist, artistSlug, splitArtists } from "@/lib/artistName";
import { artistPhoto, type ArtistPhotoOverrides } from "@/lib/artistPhotos";
import { usePlayer } from "@/components/PlayerProvider";
import { useToast } from "@/components/Toast";

export const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

export const EMPTY_TRACK: Track = {
  id: "empty",
  title: "No songs yet",
  artist: "Ask Wavvy AI to add one",
  album: "",
  mood: "Chill",
  plays: "",
  src: "",
  gradient: "#17365f",
  glow: "transparent",
  lyrics: [],
};

/** Requested (seeded / agent-approved) song -> library track, audio-only. */
function requestToTrack(r: SongRequest): Track {
  return {
    id: `yt-${r.videoId}`,
    title: r.title,
    artist: r.artist || canonicalArtist({ channel: r.channel, title: r.title, query: r.query }),
    album: "Trending on Wavvy",
    mood: r.mood || "Chill",
    plays: r.duration ? fmt(r.duration) : "",
    src: "",
    cover: r.thumbnail,
    gradient: "#17365f",
    glow: "transparent",
    ...parseLyrics(r.lyrics || ""),
    youtubeId: r.videoId,
    durationSec: r.duration,
    addedAt: r.createdAt || 0,
  };
}

export type MyPlaylist = { id: string; name: string; songIds: string[] };
export type ArtistCard = { name: string; cover?: string; photo?: string; gradient: string; count: number };

type LibraryApi = {
  tracks: Track[];
  track: Track;
  artists: ArtistCard[];
  user: { id: string; name: string; email: string } | null;
  setUser: (u: { id: string; name: string; email: string } | null) => void;
  myPlaylists: MyPlaylist[];
  setMyPlaylists: (p: MyPlaylist[] | ((prev: MyPlaylist[]) => MyPlaylist[])) => void;
  liked: Set<number | string>;
  toggleLike: (id: number | string) => void;
  follows: Set<string>;
  toggleFollow: (slug: string) => void;
  history: { id: string; at: number }[];
  notice: string;
  showNotice: (msg: string) => void;
  showError: (msg: string) => void;
  createPlaylist: (song?: Track) => Promise<void>;
  addToPlaylist: (playlistId: string, song: Track) => Promise<void>;
  menuTrack: Track | null;
  setMenuTrack: (t: Track | null) => void;
  playTrack: (list: Track[], i: number) => void;
  toggle: () => void;
  /** Refetch tracks/requests/playlists now (realtime polling uses this too). */
  refreshLibrary: () => void;
  /** Optimistically insert a just-added requested song, no refresh needed. */
  addRequestedTrack: (r: SongRequest) => void;
  /** Fetch synced lyrics (LRCLIB, cached server-side) if only a hook line is stored. */
  ensureLyrics: (t: Track) => void;
  applyLyrics: (id: string, lyrics: string[], lyricTimes?: number[]) => void;
};

const LibraryContext = createContext<LibraryApi | null>(null);

export function useLibrary(): LibraryApi {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}

export default function LibraryProvider({ children }: { children: React.ReactNode }) {
  const player = usePlayer();
  const toast = useToast();
  const [uploaded, setUploaded] = useState<Track[]>([]);
  const [requested, setRequested] = useState<Track[]>([]);
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [myPlaylists, setMyPlaylists] = useState<MyPlaylist[]>([]);
  const [liked, setLiked] = useState<Set<number | string>>(new Set());
  const [follows, setFollows] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<{ id: string; at: number }[]>([]);
  const [menuTrack, setMenuTrack] = useState<Track | null>(null);
  const [notice, setNotice] = useState("");
  const [photoOverrides, setPhotoOverrides] = useState<ArtistPhotoOverrides>({});

  const tracks = useMemo(() => [...uploaded, ...requested], [uploaded, requested]);
  const track = player.current || tracks[0] || EMPTY_TRACK;

  const refreshLibrary = useCallback(() => {
    fetch("/api/tracks", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { tracks?: StoredTrack[] }) =>
        setUploaded(
          (data.tracks || []).map((t) => {
            const tr = storedToTrack(t);
            return { ...tr, artist: canonicalArtist({ artist: t.artist, title: t.title }) };
          })
        )
      )
      .catch(() => {});
    fetch("/api/requests", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { requests?: SongRequest[] }) =>
        setRequested((prev) => {
          const fresh = (data.requests || []).filter((r) => r.status === "approved").map(requestToTrack);
          // Blob reads can lag a few seconds after a write; keep any
          // optimistic just-added song the fresh list doesn't have yet.
          const freshIds = new Set(fresh.map((t) => String(t.id)));
          const optimistic = prev.filter((t) => !freshIds.has(String(t.id)) && (t as Track & { optimisticAt?: number }).optimisticAt && Date.now() - ((t as Track & { optimisticAt?: number }).optimisticAt || 0) < 60000);
          return [...optimistic, ...fresh];
        })
      )
      .catch(() => {});
    fetch("/api/artists", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { photos?: ArtistPhotoOverrides }) => setPhotoOverrides(d.photos || {}))
      .catch(() => {});
    fetch("/api/playlists", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { playlists?: MyPlaylist[] }) => setMyPlaylists(d.playlists || []))
      .catch(() => {});
  }, []);

  const addRequestedTrack = useCallback((r: SongRequest) => {
    if (r.status !== "approved") return;
    const track = { ...requestToTrack(r), optimisticAt: Date.now() } as Track;
    setRequested((prev) =>
      prev.some((t) => String(t.id) === String(track.id)) ? prev : [track, ...prev]
    );
    // Reconcile with the server shortly after (Blob lag ~5-10s).
    setTimeout(refreshLibrary, 4000);
  }, [refreshLibrary]);

  // Offline opening: restore the last known song list instantly
  // (service worker serves the shell; this serves the songs), then
  // the network refresh below replaces it when online.
  useEffect(() => {
    try {
      const snap = JSON.parse(localStorage.getItem("wavvy-library-snapshot") || "null") as
        | { uploaded?: Track[]; requested?: Track[] }
        | null;
      if (snap?.uploaded?.length) setUploaded(snap.uploaded);
      if (snap?.requested?.length) setRequested(snap.requested);
    } catch {}
  }, []);
  useEffect(() => {
    if (!uploaded.length && !requested.length) return;
    try {
      localStorage.setItem(
        "wavvy-library-snapshot",
        JSON.stringify({ uploaded, requested: requested.slice(0, 100) })
      );
    } catch {}
  }, [uploaded, requested]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("wavvy-liked") || "[]") as (number | string)[];
      setLiked(new Set(saved));
      setFollows(new Set(JSON.parse(localStorage.getItem("wavvy-follows") || "[]") as string[]));
      setHistory(JSON.parse(localStorage.getItem("wavvy-history") || "[]"));
    } catch {}
    refreshLibrary();
  }, [refreshLibrary]);

  // Realtime, but gentle on slow mobile data: first poll is deferred
  // 20s (initial load already fetched), then every 30s while visible
  // (60s on Data Saver/2G). Focus/return refresh is throttled so
  // tab-switching doesn't refetch three APIs every time. Optimistic
  // adds still appear instantly; "wavvy:library-changed" is immediate.
  useEffect(() => {
    const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = conn?.saveData || /^(slow-)?2g$/.test(conn?.effectiveType || "");
    let last = Date.now();
    const maybe = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - last < 10000) return;
      last = Date.now();
      refreshLibrary();
    };
    const immediate = () => { last = Date.now(); refreshLibrary(); };
    let iv: number | undefined;
    const startTimer = window.setTimeout(() => {
      iv = window.setInterval(maybe, slow ? 60000 : 30000);
    }, 20000);
    window.addEventListener("focus", maybe);
    document.addEventListener("visibilitychange", maybe);
    window.addEventListener("wavvy:library-changed", immediate);
    return () => {
      window.clearTimeout(startTimer);
      if (iv) window.clearInterval(iv);
      window.removeEventListener("focus", maybe);
      document.removeEventListener("visibilitychange", maybe);
      window.removeEventListener("wavvy:library-changed", immediate);
    };
  }, [refreshLibrary]);

  // Auth state must refresh on navigation: this provider sits in the root
  // layout and never remounts, so a fetch-once-on-mount left the UI
  // showing "Log in" after a successful client-side login redirect.
  const pathname = usePathname();
  useEffect(() => {
    let cancelled = false;
    const loadAuth = async (attempt = 0): Promise<void> => {
      try {
        const d = (await (await fetch("/api/auth/me", { cache: "no-store" })).json()) as {
          user?: { id: string; name: string; email: string } | null;
        };
        if (cancelled) return;
        if (d.user) setUser(d.user);
        else if (attempt < 3 && localStorage.getItem("wavvy-logged-in") === "1") {
          // Just registered/logged in but session read lagged — retry briefly.
          setTimeout(() => loadAuth(attempt + 1), 1200);
        } else setUser(null);
      } catch {}
    };
    loadAuth();
    return () => { cancelled = true; };
  }, [pathname]);

  useEffect(() => {
    try {
      if (user) localStorage.setItem("wavvy-logged-in", "1");
      else localStorage.removeItem("wavvy-logged-in");
      setHistory(JSON.parse(localStorage.getItem("wavvy-history") || "[]"));
    } catch {}
  }, [user, player.current?.id]);

  const artists = useMemo<ArtistCard[]>(() => {
    const seen = new Map<string, ArtistCard>();
    tracks.forEach((t) => {
      // Duet credit = one card per singer, song counted for each —
      // never a combined "A & B" artist card.
      splitArtists(t.artist).forEach((name) => {
        const slug = artistSlug(name);
        const existing = seen.get(slug);
        if (existing) {
          existing.count += 1;
          if (!existing.photo) existing.photo = artistPhoto(name, photoOverrides);
          if (!existing.cover && t.cover) existing.cover = t.cover;
        } else
          seen.set(slug, {
            name,
            cover: t.cover,
            photo: artistPhoto(name, photoOverrides),
            gradient: t.gradient,
            count: 1,
          });
      });
    });
    return [...seen.values()];
  }, [tracks, photoOverrides]);

  const showNotice = useCallback((msg: string) => toast.success(msg), [toast]);
  const showError = useCallback((msg: string) => toast.error(msg), [toast]);

  const toggleLike = useCallback((id: number | string) => {
    if (!user) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    const wasLiked = liked.has(id);
    const songTitle = tracks.find((t) => String(t.id) === String(id))?.title;
    setLiked((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      try {
        localStorage.setItem("wavvy-liked", JSON.stringify([...s]));
      } catch {}
      return s;
    });
    toast.success(wasLiked ? `Removed from Liked songs` : `Added to Liked songs${songTitle ? ` — ${songTitle}` : ""}`);
  }, [user, liked, tracks, toast]);

  const toggleFollow = useCallback((slug: string) => {
    if (!user) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    const wasFollowing = follows.has(slug);
    setFollows((prev) => {
      const s = new Set(prev);
      if (s.has(slug)) s.delete(slug);
      else s.add(slug);
      try { localStorage.setItem("wavvy-follows", JSON.stringify([...s])); } catch {}
      return s;
    });
    toast.success(wasFollowing ? "Unfollowed artist" : "Following artist");
  }, [user, follows, toast]);

  const createPlaylist = useCallback(
    async (song?: Track) => {
      if (!user) {
        window.location.href = "/login?next=/library";
        return;
      }
      const name = await toast.prompt({
        title: "New playlist",
        label: "Playlist name",
        initialValue: song ? `${song.title} mix` : "My playlist",
        confirmLabel: "Create",
      });
      if (name === null || !name.trim()) return;
      try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await res.json().catch(() => ({}))) as { playlist?: MyPlaylist };
      if (data.playlist) {
        let created = data.playlist;
        if (song) {
          const r2 = await fetch("/api/playlists", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: created.id, addSongId: String(song.id) }),
          });
          const d2 = (await r2.json().catch(() => ({}))) as { playlist?: MyPlaylist };
          if (d2.playlist) created = d2.playlist;
        }
        setMyPlaylists((p) => [created, ...p]);
        showNotice(`Playlist "${created.name}" created`);
      } else {
        toast.error("Could not create the playlist. Please try again.");
      }
      } catch {
        toast.error("Could not create the playlist. Check your connection.");
      }
      setMenuTrack(null);
    },
    [user, showNotice, toast]
  );

  const addToPlaylist = useCallback(
    async (playlistId: string, song: Track) => {
      const target = myPlaylists.find((x) => x.id === playlistId);
      if (target?.songIds.includes(String(song.id))) {
        toast.info(`Already in ${target.name}`);
        setMenuTrack(null);
        return;
      }
      try {
      const res = await fetch("/api/playlists", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: playlistId, addSongId: String(song.id) }),
      });
      const data = (await res.json().catch(() => ({}))) as { playlist?: MyPlaylist };
      if (data.playlist) {
        setMyPlaylists((p) => p.map((x) => (x.id === playlistId ? data.playlist! : x)));
        showNotice(`Added to ${data.playlist.name}`);
      } else {
        toast.error("Could not add the song. Please try again.");
      }
      } catch {
        toast.error("Could not add the song. Check your connection.");
      }
      setMenuTrack(null);
    },
    [showNotice, toast, myPlaylists]
  );

  const playTrack = useCallback(
    (list: Track[], i: number) => player.playQueue(list, i),
    [player]
  );

  // Shared song link (/?song=<id>): once the library loads, put that
  // song in the player and start it. Browsers may block autoplay
  // without a tap — the song still sits loaded, one tap from playing.
  // The param is removed so refresh/navigation doesn't replay it.
  const sharedSongHandled = useRef<string | null>(null);
  useEffect(() => {
    if (!tracks.length) return;
    let id: string | null = null;
    try {
      id = new URLSearchParams(window.location.search).get("song");
    } catch {}
    if (!id || sharedSongHandled.current === id) return;
    const idx = tracks.findIndex((t) => String(t.id) === id);
    if (idx < 0) return; // library may still be loading; retry on change
    sharedSongHandled.current = id;
    player.playQueue(tracks, idx);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("song");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks]);
  const applyLyrics = useCallback((id: string, lyrics: string[], lyricTimes?: number[]) => {
    const patch = (list: Track[]) =>
      list.map((x) => (String(x.id) === id ? { ...x, lyrics, lyricTimes } : x));
    setUploaded(patch);
    setRequested(patch);
  }, []);
  const lyricsAsked = useRef<Set<string>>(new Set());
  const ensureLyrics = useCallback((t: Track) => {
    const key = String(t.id);
    if (!t || key === "empty" || t.lyrics.length > 4 || lyricsAsked.current.has(key)) return;
    lyricsAsked.current.add(key);
    fetch(`/api/lyrics?id=${encodeURIComponent(key)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { lyrics?: string[]; lyricTimes?: number[] } | null) => {
        if (!data?.lyrics?.length || data.lyrics.length <= t.lyrics.length) return;
        applyLyrics(key, data.lyrics, data.lyricTimes);
      })
      .catch(() => {});
  }, [applyLyrics]);

  const toggle = useCallback(() => {
    if (!player.current && tracks.length) return player.playQueue(tracks, 0);
    player.toggle();
  }, [player, tracks]);

  const api = useMemo<LibraryApi>(
    () => ({
      tracks, track, artists, user, setUser, myPlaylists, setMyPlaylists,
      liked, toggleLike, follows, toggleFollow, history, notice, showNotice, showError, createPlaylist, addToPlaylist,
      menuTrack, setMenuTrack, playTrack, toggle, refreshLibrary, addRequestedTrack, ensureLyrics, applyLyrics,
    }),
    [tracks, track, artists, user, myPlaylists, liked, toggleLike, follows, toggleFollow, history, notice, showNotice, showError, createPlaylist, addToPlaylist, menuTrack, playTrack, toggle, refreshLibrary, addRequestedTrack, ensureLyrics, applyLyrics]
  );

  return <LibraryContext.Provider value={api}>{children}</LibraryContext.Provider>;
}

/** "Add to playlist" dropdown for a song. */
export function PlaylistMenu({ song }: { song: Track }) {
  const { user, myPlaylists, addToPlaylist, createPlaylist } = useLibrary();
  return (
    <div className="absolute bottom-full right-0 z-50 mb-2 w-60 rounded-md bg-[var(--surface-3)] p-1.5">
      <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[color:var(--muted)]">
        Add to playlist
      </p>
      {!user ? (
        <Link href="/login?next=/library" className="block rounded px-3 py-2 text-sm text-white hover:bg-[var(--surface-hover)]">
          Log in to create playlists
        </Link>
      ) : (
        <>
          {myPlaylists.map((p) => (
            <button
              key={p.id}
              onClick={() => addToPlaylist(p.id, song)}
              className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm text-white hover:bg-[var(--surface-hover)]"
            >
              <span className="truncate">{p.name}</span>
              <span className="text-xs text-[color:var(--muted)]">{p.songIds.length}</span>
            </button>
          ))}
          <button
            onClick={() => createPlaylist(song)}
            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm font-semibold text-white hover:bg-[var(--surface-hover)]"
          >
            <Plus className="h-4 w-4" /> New playlist
          </button>
        </>
      )}
    </div>
  );
}

export { lyricStart };
