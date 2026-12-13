"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Music2,
  Search,
  ShieldCheck,
  Users,
  Trash2,
  Upload,
  Waves,
} from "lucide-react";
import { parseLyrics, type StoredTrack } from "@/lib/db";
import type { SongRequest } from "@/lib/agent";
import Logo from "@/components/Logo";
import Link from "next/link";
import { slugify } from "@/lib/artists";
import { splitArtists } from "@/lib/artistName";
import { smallThumb } from "@/lib/thumb";
import { artistPhoto, type ArtistPhotoOverrides } from "@/lib/artistPhotos";
import ArtistPhoto from "@/components/ArtistPhoto";
import { LoadingLogo, PageLoading } from "@/components/LoadingScreen";
import { useToast } from "@/components/Toast";
const MOODS = ["Chill", "Happy", "Sad", "Party", "Focus"];

const inputCls =
  "w-full rounded-xl border border-white/[0.09] bg-[var(--surface)] px-4 py-3 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent)] focus:outline-none";
const labelCls = "mb-1.5 block text-[13px] font-semibold text-[color:var(--text-soft)]";

/** Upload a file straight to ImageKit with a server-issued signature. */
async function uploadToImageKit(file: File, folder: string): Promise<string> {
  const authRes = await fetch("/api/upload", { method: "POST" });
  const auth = (await authRes.json().catch(() => ({}))) as {
    token?: string;
    expire?: number;
    signature?: string;
    publicKey?: string;
    error?: string;
  };
  if (!authRes.ok || !auth.token || !auth.signature || !auth.publicKey) {
    throw new Error(auth.error || "Could not start the upload. Please log in again.");
  }
  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name);
  form.append("folder", folder);
  form.append("useUniqueFileName", "true");
  form.append("publicKey", auth.publicKey);
  form.append("signature", auth.signature);
  form.append("expire", String(auth.expire));
  form.append("token", auth.token);
  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
  if (!res.ok || !data.url) throw new Error(data.message || "ImageKit upload failed.");
  return data.url;
}

export type AdminSection = "overview" | "upload" | "songs" | "requests" | "users" | "artists" | "playlists";

type AdminUserT = { id: string; name: string; email: string; createdAt: number; songsAdded: number; playlists: number };
/* Module-level cache: switching admin tabs remounts this component, so keep
   auth + data here to avoid login-form flash / counts resetting to 0. */
type AdminPlaylistT = { id: string; userId: string; name: string; songIds: string[]; createdAt: number; ownerName: string; ownerEmail: string };
const adminCache: { authed: boolean | null; songs: StoredTrack[]; requests: SongRequest[]; users: AdminUserT[]; playlists: AdminPlaylistT[]; revealed: boolean } = {
  authed: null, songs: [], requests: [], users: [], playlists: [], revealed: false,
};

export default function AdminPanel({ section = "overview" }: { section?: AdminSection }) {
  const toast = useToast();
  const tab = section;
  const [authed, setAuthed] = useState<boolean | null>(adminCache.authed);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [mood, setMood] = useState("Chill");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [songs, setSongs] = useState<StoredTrack[]>(adminCache.songs);
  const [loadingSongs, setLoadingSongs] = useState(adminCache.songs.length === 0);
  const [requests, setRequests] = useState<SongRequest[]>(adminCache.requests);
type AdminUser = AdminUserT;
  const [users, setUsers] = useState<AdminUser[]>(adminCache.users);
  const [userSearch, setUserSearch] = useState("");
  const [playlists, setPlaylists] = useState<AdminPlaylistT[]>(adminCache.playlists);
  const [songSearch, setSongSearch] = useState("");
  const [requestSearch, setRequestSearch] = useState("");
  const [photoOverrides, setPhotoOverrides] = useState<ArtistPhotoOverrides>({});
  const [photoDrafts, setPhotoDrafts] = useState<Record<string, string>>({});
  const [photoSaving, setPhotoSaving] = useState("");

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authed?: boolean }) => { adminCache.authed = !!d.authed; setAuthed(!!d.authed); })
      .catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/tracks", { cache: "no-store" });
      const data = (await res.json()) as { tracks?: StoredTrack[] };
      adminCache.songs = data.tracks || [];
      setSongs(adminCache.songs);
    } catch {
      if (!adminCache.songs.length) setSongs([]);
    } finally {
      setLoadingSongs(false);
    }
  }, []);

  const refreshRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/requests", { cache: "no-store" });
      const data = (await res.json()) as { requests?: SongRequest[] };
      adminCache.requests = data.requests || [];
      setRequests(adminCache.requests);
    } catch {}
  }, []);

  const refreshUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = (await res.json()) as { users?: AdminUser[] };
      adminCache.users = data.users || [];
      setUsers(adminCache.users);
    } catch {}
  }, []);
  const refreshArtistPhotos = useCallback(async () => {
    try {
      const res = await fetch("/api/artists", { cache: "no-store" });
      const data = (await res.json()) as { photos?: ArtistPhotoOverrides };
      setPhotoOverrides(data.photos || {});
    } catch {}
  }, []);
  const saveArtistPhoto = async (name: string, clear = false) => {
    const slug = slugify(name);
    const photo = (photoDrafts[slug] ?? artistPhoto(name, photoOverrides) ?? "").trim();
    setPhotoSaving(slug);
    try {
      const res = await fetch("/api/admin/artists", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, photo, clear }),
      });
      const data = (await res.json().catch(() => ({}))) as { photos?: ArtistPhotoOverrides; error?: string };
      if (!res.ok) toast.error(data.error || "Could not save the photo URL.");
      else if (data.photos) {
        toast.success(clear ? `Photo reset for ${name}` : `Photo saved for ${name}`);
        setPhotoOverrides(data.photos);
        setPhotoDrafts((d) => { const next = { ...d }; delete next[slug]; return next; });
      }
    } catch {
      toast.error("Could not save the photo URL.");
    } finally {
      setPhotoSaving("");
    }
  };
  const refreshPlaylists = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/playlists", { cache: "no-store" });
      const data = (await res.json()) as { playlists?: AdminPlaylistT[] };
      adminCache.playlists = data.playlists || [];
      setPlaylists(adminCache.playlists);
    } catch {}
  }, []);
  useEffect(() => {
    if (authed) {
      refresh();
      refreshRequests();
      refreshUsers();
      refreshPlaylists();
      refreshArtistPhotos();
    }
  }, [authed, refresh, refreshRequests, refreshUsers, refreshPlaylists, refreshArtistPhotos]);

  // Realtime: counts/users/songs/requests refresh every 10s while the
  // tab is visible, and immediately on focus/return — no manual reload.
  useEffect(() => {
    if (!authed) return;
    const all = () => { refresh(); refreshRequests(); refreshUsers(); refreshPlaylists(); };
    const iv = setInterval(() => { if (document.visibilityState === "visible") all(); }, 30000);
    const onVis = () => { if (document.visibilityState === "visible") all(); };
    window.addEventListener("focus", all);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(iv);
      window.removeEventListener("focus", all);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [authed, refresh, refreshRequests, refreshUsers, refreshPlaylists]);

  /* GSAP reveal */
  useEffect(() => {
    if (!rootRef.current || adminCache.revealed) return;
    adminCache.revealed = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    import("gsap").then(({ default: gsap }) => {
      if (cancelled || !rootRef.current) return;
      ctx = gsap.context(() => {
        gsap.from("[data-admin-reveal]", {
          y: 34,
          opacity: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: "power3.out",
        });
      }, rootRef);
    }).catch(() => {});
    return () => { cancelled = true; ctx?.revert(); };
  }, [authed]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        adminCache.authed = true;
        setAuthed(true);
        toast.success("Welcome back, admin");
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setPwError(data.error || "Wrong password. Please try again.");
        toast.error(data.error || "Wrong password. Please try again.");
      }
    } catch {
      setPwError("Could not reach the server. Please try again.");
    }
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    adminCache.authed = false;
    setAuthed(false);
    setPassword("");
    toast.success("Logged out of admin");
  };

  const pickCover = (f: File | null) => {
    setCoverFile(f);
    setCoverPreview(f ? URL.createObjectURL(f) : "");
  };

  const resetForm = () => {
    setTitle("");
    setArtist("");
    setAlbum("");
    setMood("Chill");
    setAudioFile(null);
    setAudioUrl("");
    pickCover(null);
    setLyrics("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSuccess("");
    if (!title.trim() || !artist.trim()) {
      setFormError("Title and artist are required.");
      return;
    }
    if (mode === "upload" && !audioFile) {
      setFormError("Please choose an audio file (MP3).");
      return;
    }
    if (mode === "upload" && audioFile && audioFile.size > 100 * 1024 * 1024) {
      setFormError("Audio file is too large (max 100 MB).");
      return;
    }
    if (mode === "url") {
      try {
        const u = new URL(audioUrl.trim());
        if (!/^https?:$/.test(u.protocol)) throw new Error();
      } catch {
        setFormError("Please paste a valid audio URL (https://…).");
        return;
      }
    }
    setSaving(true);
    try {
      const parsed = parseLyrics(lyrics);
      let finalAudioUrl = audioUrl.trim();
      if (mode === "upload" && audioFile) {
        finalAudioUrl = await uploadToImageKit(audioFile, "/wavvy/audio");
      }
      let coverUrl: string | undefined;
      if (coverFile) {
        coverUrl = await uploadToImageKit(coverFile, "/wavvy/covers");
      }
      const res = await fetch("/api/tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          artist: artist.trim(),
          album: album.trim(),
          mood,
          lyrics: parsed.lyrics,
          lyricTimes: parsed.lyricTimes,
          audioUrl: finalAudioUrl,
          coverUrl,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not save the song.");
      }
      // Optimistic: show the new song immediately, then reconcile.
      const created = (await res.clone().json().catch(() => ({}))) as { track?: StoredTrack };
      if (created.track) {
        adminCache.songs = [created.track, ...adminCache.songs.filter((s) => s.id !== created.track!.id)];
        setSongs(adminCache.songs);
      }
      window.dispatchEvent(new Event("wavvy:library-changed"));
      setTimeout(refresh, 4000);
      const addedTitle = title.trim();
      resetForm();
      setSuccess(`“${addedTitle}” added. It now appears at the top of Trending for every visitor.`);
      toast.success(`Song added — ${addedTitle}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the song.");
      setFormError(
        err instanceof Error ? err.message : "Could not save the song. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------- session check: shell skeleton, no login flash ---------- */
  if (authed === null) {
    return (
<PageLoading />
    );
  }

  /* ---------- password gate ---------- */
  if (!authed) {
    return (
      <div ref={rootRef} className="grid min-h-screen place-items-center px-4 py-10">
        <div data-admin-reveal className="w-full max-w-sm">
          <a href="/" className="mb-8 flex justify-center" aria-label="Wavvy home"><Logo /></a>
          <form
            onSubmit={login}
            className="rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-6 sm:p-8"
          >
            <span
              className="grid h-12 w-12 place-items-center rounded-2xl"
              style={{ background: "var(--accent-soft)" }}
            >
              <Lock className="h-6 w-6" style={{ color: "var(--accent)" }} />
            </span>
            <h1 className="font-display mt-4 text-2xl font-extrabold text-white">Admin Panel</h1>
            <p className="mt-1 text-sm text-[color:var(--muted)]">Sign in with Google, or enter the admin email and password to manage songs.</p>
            <a
              href="/api/auth/google?next=%2Fadmin"
              className="btn-press mt-6 flex w-full items-center justify-center gap-2.5 rounded-full bg-white py-3 text-[15px] font-bold text-[#1f1f1f]"
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
              </svg>
              Continue with Google
            </a>
            <label className={`${labelCls} mt-6`} htmlFor="admin-email">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              autoComplete="email"
              autoFocus
              className={inputCls}
            />
            <label className={`${labelCls} mt-4`} htmlFor="admin-password">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className={inputCls}
            />
            {pwError && <p className="mt-2 text-sm font-medium text-rose-400">{pwError}</p>}
            <button
              type="submit"
              className="accent-grad mt-5 w-full rounded-full py-3 text-[15px] font-bold text-white btn-press"
            >
              Unlock
            </button>
            <a
              href="/"
              className="mt-4 flex items-center justify-center gap-1.5 text-sm text-[color:var(--muted)] transition-colors hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Wavvy
            </a>
          </form>
        </div>
      </div>
    );
  }

  /* ---------- admin ---------- */
  return (
    <div ref={rootRef} className="mx-auto min-h-screen w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <header data-admin-reveal className="flex flex-wrap items-center gap-3">
        <a href="/" aria-label="Wavvy home"><Logo /></a>
        <span
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white"
          style={{ background: "var(--accent)" }}
        >
          <ShieldCheck className="h-3.5 w-3.5" /> Admin Panel
        </span>
        <div className="ml-auto flex items-center gap-2">
          <a
            href="/"
            className="flex items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--surface)]"
          >
            <ArrowLeft className="h-4 w-4" /> View site
          </a>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[color:var(--text-soft)] transition-colors hover:bg-[var(--surface)] hover:text-white"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </header>

      <div data-admin-reveal className="mt-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {tab === "overview" ? "Dashboard" : tab.charAt(0).toUpperCase() + tab.slice(1)}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--muted)]">
          {tab === "overview"
            ? "Wavvy at a glance — pick a card to manage that section."
            : "Manage this section of Wavvy."}
        </p>
        {tab === "overview" && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Songs", href: "/admin/songs", value: songs.length + requests.filter((r) => r.status === "approved").length, sub: `${songs.length} uploaded · ${requests.filter((r) => r.status === "approved").length} requested` },
            { label: "Users", href: "/admin/users", value: users.length, sub: "registered accounts" },
            { label: "Requests", href: "/admin/requests", value: requests.length, sub: `${requests.filter((r) => r.status === "rejected").length} rejected` },
            { label: "Artists", href: "/admin/artists", value: new Set([...songs.flatMap((x) => splitArtists(x.artist)), ...requests.flatMap((x) => splitArtists(x.artist || x.channel))]).size, sub: "unique artists" },
          ].map((stat) => (
            <Link key={stat.label} href={stat.href} prefetch className="group rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 transition-colors hover:border-[color:var(--accent)] hover:bg-[var(--surface-hover)]">
              <p className="text-xs font-bold uppercase tracking-wide text-[color:var(--muted)] group-hover:text-white">{stat.label} →</p>
              <p className="mt-1 text-3xl font-extrabold text-white">{stat.value}</p>
              <p className="mt-0.5 text-xs text-[color:var(--muted-2)]">{stat.sub}</p>
            </Link>
          ))}
        </div>
        )}
        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Admin sections">
          {([
            { id: "overview", label: "Overview", href: "/admin" },
            { id: "upload", label: "Upload", href: "/admin/upload" },
            { id: "songs", label: `Songs (${songs.length})`, href: "/admin/songs" },
            { id: "requests", label: `Requests (${requests.length})`, href: "/admin/requests" },
            { id: "users", label: `Users (${users.length})`, href: "/admin/users" },
            { id: "artists", label: "Artists", href: "/admin/artists" },
            { id: "playlists", label: `Playlists (${playlists.length})`, href: "/admin/playlists" },
          ] as const).map((t) => (
            <Link key={t.id} href={t.href} prefetch
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${tab === t.id ? "bg-white text-black" : "bg-[var(--surface-2)] text-[color:var(--text-soft)] hover:text-white"}`}>
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className={`mt-6 grid items-start gap-5 lg:grid-cols-1 ${(tab !== "upload" && tab !== "songs") ? "hidden" : ""}`}>
        {/* ---------- add song form ---------- */}
        <form
          data-admin-reveal
          onSubmit={submit}
          className={`rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 sm:p-7 ${tab !== "upload" ? "hidden" : ""}`}
        >
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--surface)] p-1.5">
            {(
              [
                { id: "upload", label: "Upload file", icon: Upload },
                { id: "url", label: "Add by URL", icon: Link2 },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id)}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors ${
                  mode === t.id ? "accent-grad text-white" : "text-[color:var(--muted)] hover:text-white"
                }`}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>

          {mode === "upload" ? (
            <div className="mt-5">
              <label className={labelCls} htmlFor="audio-file">
                Audio file (MP3) *
              </label>
              <label
                htmlFor="audio-file"
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-[color:var(--border)] bg-white/[0.02] px-4 py-5 transition-colors hover:border-[color:var(--accent)]"
              >
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
                  style={{ background: "var(--accent-soft)" }}
                >
                  <Music2 className="h-5 w-5" style={{ color: "var(--accent)" }} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-white">
                    {audioFile ? audioFile.name : "Choose an audio file"}
                  </span>
                  <span className="block text-xs text-[color:var(--muted-2)]">
                    {audioFile
                      ? `${(audioFile.size / 1024 / 1024).toFixed(1)} MB`
                      : "MP3, M4A, WAV or OGG — up to 100 MB"}
                  </span>
                </span>
              </label>
              <input
                id="audio-file"
                type="file"
                accept="audio/*,.mp3,.m4a,.wav,.ogg"
                className="hidden"
                onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              />
            </div>
          ) : (
            <div className="mt-5">
              <label className={labelCls} htmlFor="audio-url">
                Audio URL *
              </label>
              <input
                id="audio-url"
                type="url"
                value={audioUrl}
                onChange={(e) => setAudioUrl(e.target.value)}
                placeholder="https://example.com/song.mp3"
                className={inputCls}
              />
              <p className="mt-1.5 text-xs text-[color:var(--muted-2)]">
                Direct link to an audio file. The host must allow playback from other sites.
              </p>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="song-title">
                Song title *
              </label>
              <input
                id="song-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Midnight Frequency"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="song-artist">
                Artist *
              </label>
              <input
                id="song-artist"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Nova Rey"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="song-album">
                Album (optional)
              </label>
              <input
                id="song-album"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Album name"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="song-mood">
                Mood
              </label>
              <select
                id="song-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className={`${inputCls} appearance-none [&>option]:bg-[var(--panel)]`}
              >
                {MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div
              className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[var(--surface)]"
              aria-hidden
            >
              {coverPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverPreview} alt="" className="h-full w-full object-contain" />
              ) : (
                <ImagePlus className="h-6 w-6 text-[color:var(--muted-2)]" />
              )}
            </div>
            <div className="min-w-0">
              <label className={labelCls} htmlFor="cover-file">
                Cover image (optional)
              </label>
              <input
                id="cover-file"
                type="file"
                accept="image/*"
                onChange={(e) => pickCover(e.target.files?.[0] || null)}
                className="block w-full text-sm text-[color:var(--muted)] file:mr-3 file:rounded-full file:border-0 file:bg-[var(--surface)] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-white/[0.12]"
              />
              <p className="mt-1 text-xs text-[color:var(--muted-2)]">No cover? A plain solid cover is generated.</p>
            </div>
          </div>

          <div className="mt-5">
            <label className={labelCls} htmlFor="song-lyrics">
              Lyrics (optional)
            </label>
            <textarea
              id="song-lyrics"
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              rows={7}
              placeholder={"One line per row…\nOptional exact timing: [0:12] This line starts at 12 seconds\n[0:17] Next line here"}
              className={`${inputCls} resize-y leading-relaxed`}
            />
            <p className="mt-1.5 text-xs text-[color:var(--muted-2)]">
              Lines highlight in sync while the song plays. Without timestamps they spread evenly
              across the song.
            </p>
          </div>

          {formError && (
            <p className="mt-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300">
              {formError}
            </p>
          )}
          {success && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
              <Check className="mt-0.5 h-4 w-4 shrink-0" /> {success}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="accent-grad mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[15px] font-bold text-white btn-press disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
            {saving ? "Saving…" : "Add song to Wavvy"}
          </button>
        </form>

        {/* ---------- uploaded list ---------- */}
        <section data-admin-reveal className={`rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 sm:p-7 ${tab !== "songs" ? "hidden" : ""}`}>
          <h2 className="font-display text-xl font-extrabold text-white">
            Uploaded songs{" "}
            <span className="text-[color:var(--accent)]">({songs.length})</span>
          </h2>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            Edit title or artist, or delete a song. Changes apply on the home page instantly.
          </p>
          <input value={songSearch} onChange={(e) => setSongSearch(e.target.value)}
            placeholder="Search songs or artists…" aria-label="Search uploaded songs"
            className="mt-4 w-full max-w-md rounded-full border border-[color:var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none" />

          {loadingSongs ? (
            <div role="status" aria-label="Loading" aria-busy="true" className="mt-8 flex justify-center py-6">
              <LoadingLogo className="h-10 w-[78px]" />
            </div>
          ) : songs.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[color:var(--border)] px-5 py-10 text-center">
              <Music2 className="mx-auto h-8 w-8 text-[color:var(--muted-2)]" />
              <p className="mt-3 text-sm font-semibold text-white">No uploaded songs yet</p>
              <p className="mt-1 text-sm text-[color:var(--muted-2)]">
                Use the form to add your first song.
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {songs.filter((song) => !songSearch.trim() || `${song.title} ${song.artist}`.toLowerCase().includes(songSearch.trim().toLowerCase())).map((song) => (
                <SongRow key={song.id} song={song} onChanged={refresh} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- users ---------- */}
      <section data-admin-reveal className={`mt-5 rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 sm:p-7 ${tab !== "users" ? "hidden" : ""}`}>
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
          <Users className="h-5 w-5" style={{ color: "var(--accent2)" }} />
          Users <span className="text-[color:var(--accent)]">({users.length})</span>
        </h2>
        <div className="relative mt-4 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--muted-2)]" />
          <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search by name or email…" aria-label="Search users"
            className="w-full rounded-full border border-[color:var(--border)] bg-[var(--surface-2)] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none" />
        </div>
        {(() => {
          const q = userSearch.trim().toLowerCase();
          const list = users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
          if (!list.length) return <p className="mt-6 text-sm text-[color:var(--muted-2)]">{users.length ? "No users match your search." : "No registered users yet."}</p>;
          return (
            <ul className="mt-5 divide-y divide-white/[0.06]">
              {list.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={{ background: "var(--accent)" }}>
                    {u.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate text-sm font-bold text-white">{u.name}</p>
                    <p className="truncate text-xs text-[color:var(--muted)]">{u.email} · {u.id}</p>
                  </div>
                  <p className="text-xs text-[color:var(--muted)]">Joined {new Date(u.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                  <p className="text-xs font-semibold text-[color:var(--text-soft)]">{u.songsAdded} songs added</p>
                  <p className="text-xs font-semibold text-[color:var(--text-soft)]">{u.playlists} playlists</p>
                  <span className="flex gap-1.5">
                    <button className="rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--surface-hover)]" onClick={async () => {
                      const name = await toast.prompt({ title: "Edit user", label: "Name", initialValue: u.name }); if (name === null) return;
                      const email = await toast.prompt({ title: "Edit user", label: "Email", initialValue: u.email, inputType: "email" }); if (email === null) return;
                      if (!name.trim() || !email.trim()) { toast.error("Name and email cannot be empty."); return; }
                      try {
                        const res = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: u.id, name: name.trim(), email: email.trim() }) });
                        if (!res.ok) toast.error((await res.json().catch(() => ({}))).error || "Could not save.");
                        else { toast.success(`User updated — ${name.trim()}`); refreshUsers(); }
                      } catch { toast.error("Could not save. Check your connection."); }
                    }}>Edit</button>
                    <button className="rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--surface-hover)]" onClick={async () => {
                      const password = await toast.prompt({ title: `Reset password for ${u.name}`, label: "New password (min 6 characters)", inputType: "password", confirmLabel: "Reset password" }); if (!password) return;
                      if (password.length < 6) { toast.error("Password must be at least 6 characters."); return; }
                      if (!(await toast.confirm({ message: `Reset password for ${u.email}? They will need the new password to log in.`, confirmLabel: "Reset password" }))) return;
                      try {
                        const res = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: u.id, password }) });
                        if (res.ok) toast.success(`Password reset done for ${u.name}`);
                        else toast.error((await res.json().catch(() => ({}))).error || "Could not reset.");
                      } catch { toast.error("Could not reset. Check your connection."); }
                    }}>Reset password</button>
                    <button className="rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25" onClick={async () => {
                      if (!(await toast.confirm({ message: `Delete user ${u.name} (${u.email}) and their playlists? This cannot be undone.`, confirmLabel: "Delete user" }))) return;
                      try {
                        const res = await fetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, { method: "DELETE" });
                        if (!res.ok) toast.error("Could not delete user.");
                        else { toast.success(`User deleted — ${u.name}`); refreshUsers(); refreshPlaylists(); }
                      } catch { toast.error("Could not delete user. Check your connection."); }
                    }}>Delete</button>
                  </span>
                </li>
              ))}
            </ul>
          );
        })()}
      </section>

      {/* ---------- song requests (Ask Wavvy AI) ---------- */}
      <section
        data-admin-reveal
        className={`mt-5 rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 sm:p-7 ${tab !== "requests" ? "hidden" : ""}`}
      >
        <h2 className="font-display text-xl font-extrabold text-white">
          Song requests <span className="text-[color:var(--accent)]">({requests.length})</span>
        </h2>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          From Ask Wavvy AI. Edit title, artist, thumbnail, mood or lyrics; override any
          decision or delete a request.
        </p>
        <input value={requestSearch} onChange={(e) => setRequestSearch(e.target.value)}
          placeholder="Search requests, artists or who added…" aria-label="Search song requests"
          className="mt-4 w-full max-w-md rounded-full border border-[color:var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none" />
        {requests.length === 0 ? (
          <p className="mt-6 text-sm text-[color:var(--muted-2)]">No song requests yet.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {requests.filter((r) => !requestSearch.trim() || `${r.title} ${r.artist || ""} ${r.addedBy?.name || ""} ${r.addedBy?.email || ""}`.toLowerCase().includes(requestSearch.trim().toLowerCase())).map((r) => (
              <RequestRow key={r.id} request={r} onChanged={refreshRequests} />
            ))}
          </ul>
        )}
      </section>

      {/* ---------- artists ---------- */}
      <section data-admin-reveal className={`mt-5 rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 sm:p-7 ${tab !== "artists" ? "hidden" : ""}`}>
        <h2 className="font-display text-xl font-extrabold text-white">Artists</h2>
        <p className="mt-1 text-sm text-[color:var(--muted)]">Every artist in the library, with their song count. The photo is the artist&apos;s own portrait (Wikipedia by default) — paste a different image URL to override it, save an empty field for the initials avatar, or Reset to go back to the default.</p>
        {(() => {
          const counts = new Map<string, number>();
          // One row per singer: a duet counts for each singer, no combined row.
          songs.forEach((x) => splitArtists(x.artist).forEach((a) => counts.set(a, (counts.get(a) || 0) + 1)));
          requests.filter((r) => r.status === "approved").forEach((r) => splitArtists(r.artist || r.channel).forEach((a) => counts.set(a, (counts.get(a) || 0) + 1)));
          const list = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
          if (!list.length) return <p className="mt-6 text-sm text-[color:var(--muted-2)]">No artists yet.</p>;
          return (
            <ul className="mt-5 divide-y divide-white/[0.06]">
              {list.map(([name, count]) => {
                const slug = slugify(name);
                const photo = artistPhoto(name, photoOverrides);
                return (
                <li key={name} className="py-3">
                  <div className="flex items-center gap-3">
                    <ArtistPhoto name={name} photo={photo} className="w-10 shrink-0" initialsClass="text-sm" />
                    <p className="min-w-0 flex-1 truncate text-sm font-bold text-white">{name}</p>
                    <p className="text-xs font-semibold text-[color:var(--text-soft)]">{count} {count === 1 ? "song" : "songs"}</p>
                    <Link href={`/artist/${slug}`} className="text-xs font-bold text-[color:var(--accent)] hover:underline">View profile</Link>
                    <button className="rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--surface-hover)]" onClick={async () => {
                      const to = await toast.prompt({ title: "Edit artist", label: "Artist name", initialValue: name }); if (!to || to.trim() === name) return;
                      try {
                        const res = await fetch("/api/admin/artists", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from: name, to: to.trim() }) });
                        if (!res.ok) toast.error("Could not rename artist.");
                        else { toast.success(`Artist renamed to ${to.trim()}`); refresh(); refreshRequests(); }
                      } catch { toast.error("Could not rename artist. Check your connection."); }
                    }}>Edit</button>
                    <button className="rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25" onClick={async () => {
                      if (!(await toast.confirm({ message: `Delete artist ${name} and all ${count} of their songs? This cannot be undone.`, confirmLabel: "Delete artist" }))) return;
                      try {
                        const res = await fetch(`/api/admin/artists?name=${encodeURIComponent(name)}`, { method: "DELETE" });
                        if (!res.ok) toast.error("Could not delete artist.");
                        else { toast.success(`Artist deleted — ${name}`); refresh(); refreshRequests(); }
                      } catch { toast.error("Could not delete artist. Check your connection."); }
                    }}>Delete</button>
                  </div>
                  <div className="mt-2 flex items-center gap-2 pl-[52px]">
                    <label className="sr-only" htmlFor={`photo-${slug}`}>Photo URL for {name}</label>
                    <input
                      id={`photo-${slug}`}
                      value={photoDrafts[slug] ?? photo ?? ""}
                      onChange={(e) => setPhotoDrafts((d) => ({ ...d, [slug]: e.target.value }))}
                      placeholder="Photo URL (leave empty for initials avatar)"
                      className="min-w-0 flex-1 rounded-md border border-white/[0.09] bg-[var(--surface)] px-3 py-1.5 text-xs text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent)] focus:outline-none"
                    />
                    <button
                      className="shrink-0 rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--surface-hover)] disabled:opacity-50"
                      disabled={photoSaving === slug}
                      onClick={() => saveArtistPhoto(name)}
                    >
                      {photoSaving === slug ? "Saving…" : "Save photo"}
                    </button>
                    {slug in photoOverrides && (
                      <button
                        className="shrink-0 rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--surface-hover)] disabled:opacity-50"
                        disabled={photoSaving === slug}
                        onClick={() => saveArtistPhoto(name, true)}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </li>
                );
              })}
            </ul>
          );
        })()}
      </section>

      {/* ---------- playlists ---------- */}
      <section data-admin-reveal className={`mt-5 rounded-xl border border-[color:var(--border)] bg-[var(--panel)] p-5 sm:p-7 ${tab !== "playlists" ? "hidden" : ""}`}>
        <h2 className="font-display text-xl font-extrabold text-white">Playlists <span className="text-[color:var(--accent)]">({playlists.length})</span></h2>
        <p className="mt-1 text-sm text-[color:var(--muted)]">Every user playlist. Rename or delete any playlist.</p>
        {!playlists.length ? <p className="mt-6 text-sm text-[color:var(--muted-2)]">No playlists yet.</p> : (
          <ul className="mt-5 divide-y divide-white/[0.06]">
            {playlists.map((pl) => (
              <li key={pl.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-bold text-white">{pl.name}</p>
                  <p className="truncate text-xs text-[color:var(--muted)]">by {pl.ownerName}{pl.ownerEmail ? ` · ${pl.ownerEmail}` : ""} · {pl.songIds.length} songs</p>
                </div>
                <button className="rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--surface-hover)]" onClick={async () => {
                  const name = await toast.prompt({ title: "Edit playlist", label: "Playlist name", initialValue: pl.name }); if (!name || name.trim() === pl.name) return;
                  try {
                    const res = await fetch("/api/admin/playlists", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: pl.id, name: name.trim() }) });
                    if (!res.ok) toast.error("Could not rename playlist.");
                    else { toast.success(`Playlist renamed to "${name.trim()}"`); refreshPlaylists(); }
                  } catch { toast.error("Could not rename playlist. Check your connection."); }
                }}>Edit</button>
                <button className="rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25" onClick={async () => {
                  if (!(await toast.confirm({ message: `Delete playlist "${pl.name}" by ${pl.ownerName}? This cannot be undone.`, confirmLabel: "Delete playlist" }))) return;
                  try {
                    const res = await fetch(`/api/admin/playlists?id=${encodeURIComponent(pl.id)}`, { method: "DELETE" });
                    if (!res.ok) toast.error("Could not delete playlist.");
                    else { toast.success(`Playlist deleted — ${pl.name}`); refreshPlaylists(); }
                  } catch { toast.error("Could not delete playlist. Check your connection."); }
                }}>Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="py-10 text-center text-sm text-[color:var(--muted-2)]">
        Wavvy Admin — custom backend: API routes + ImageKit storage.
      </footer>
    </div>
  );
}

function RequestRow({ request: r, onChanged }: { request: SongRequest; onChanged: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState(r.title);
  const [artist, setArtist] = useState(r.artist || "");
  const [thumbnail, setThumbnail] = useState(r.thumbnail);
  const [mood, setMood] = useState(r.mood || "Chill");
  const [lyrics, setLyrics] = useState(r.lyrics || "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [thumbBusy, setThumbBusy] = useState(false);
  const dirty =
    title !== r.title ||
    artist !== (r.artist || "") ||
    thumbnail !== r.thumbnail ||
    mood !== (r.mood || "Chill") ||
    lyrics !== (r.lyrics || "");

  const save = async () => {
    if (!title.trim()) { toast.error("Title cannot be empty."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, title: title.trim(), artist: artist.trim(), thumbnail, mood, lyrics }),
      });
      if (!res.ok) { toast.error((await res.json().catch(() => ({}))).error || "Could not save the song."); return; }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast.success(`Song saved — ${title.trim()}`);
      onChanged();
    } catch {
      toast.error("Could not save the song. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-lg border border-[color:var(--border)] bg-white/[0.02] p-3.5">
      <div className="flex flex-wrap items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={smallThumb(thumbnail || r.thumbnail)} alt="" className="aspect-video h-12 shrink-0 rounded-sm object-contain bg-[var(--bg)]" loading="lazy" />
        <div className="min-w-0 flex-1 basis-48">
          <p className="truncate text-sm font-bold text-white">{r.title}</p>
          <p className="truncate text-xs text-[color:var(--muted)]">
            {r.artist || r.channel}
            {r.query ? ` · asked: “${r.query}”` : ""}
          </p>
          <p className="mt-0.5 text-xs text-[color:var(--muted-2)]">{r.reason}</p>
          {r.addedBy && (
            <p className="mt-0.5 text-xs text-[color:var(--muted-2)]">
              Added by {r.addedBy.name}
              {r.addedBy.email ? ` · ${r.addedBy.email}` : ""}
              {r.addedBy.id ? ` · ${r.addedBy.id}` : ""}
            </p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            r.status === "approved" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
          }`}
        >
          {r.status === "approved" ? "Approved" : "Rejected"}
        </span>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={async () => {
              const next = r.status === "approved" ? "rejected" : "approved";
              if (next === "rejected" && !(await toast.confirm({ message: `Reject "${r.title}"? It will disappear from Wavvy.`, confirmLabel: "Reject" }))) return;
              try {
                const res = await fetch("/api/requests", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: r.id, status: next }),
                });
                if (!res.ok) { toast.error("Could not update the song."); return; }
                toast.success(next === "approved" ? `Approved — ${r.title}` : `Rejected — ${r.title}`);
                onChanged();
              } catch { toast.error("Could not update the song. Check your connection."); }
            }}
            className="rounded-full border border-[color:var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--surface)]"
          >
            {r.status === "approved" ? "Reject" : "Approve"}
          </button>
          <button
            onClick={async () => {
              if (!(await toast.confirm({ message: `Delete "${r.title}" from Wavvy? This cannot be undone.`, confirmLabel: "Delete song" }))) return;
              try {
                const res = await fetch(`/api/requests?id=${encodeURIComponent(r.id)}`, { method: "DELETE" });
                if (!res.ok) { toast.error("Could not delete the song."); return; }
                toast.success(`Song deleted — ${r.title}`);
                onChanged();
              } catch { toast.error("Could not delete the song. Check your connection."); }
            }}
            aria-label={`Delete request ${r.title}`}
            className="rounded-full p-2 text-[color:var(--muted-2)] transition-colors hover:bg-rose-500/10 hover:text-rose-400"
          >
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-white focus:border-[color:var(--accent2)] focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">
            Artist (renaming to an existing singer merges profiles)
          </span>
          <input
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="Real singer name, not the label/channel"
            className="w-full rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">Thumbnail</span>
          <span className="flex gap-2">
            <input
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              placeholder="Thumbnail image URL"
              className="min-w-0 flex-1 rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none"
            />
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[color:var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--surface)]">
              <ImagePlus className="h-4 w-4" />
              {thumbBusy ? "Uploading…" : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setThumbBusy(true);
                  try {
                    setThumbnail(await uploadToImageKit(file, "/wavvy/covers"));
                    toast.success("Thumbnail uploaded — press Save to apply");
                  } catch {
                    toast.error("Thumbnail upload failed. Please try again.");
                  } finally {
                    setThumbBusy(false);
                  }
                }}
              />
            </label>
          </span>
        </label>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-[160px_1fr_auto] sm:items-start">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">Mood</span>
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            className="w-full rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-white focus:border-[color:var(--accent2)] focus:outline-none"
          >
            {["Chill", "Happy", "Sad", "Party", "Focus"].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">
            Lyrics (paste here — one line per row)
          </span>
          <textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            rows={2}
            placeholder="Short hook line, or paste full lyrics…"
            className="w-full rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none"
          />
        </label>
        <button
          onClick={save}
          disabled={!dirty || busy}
          className="accent-grad btn-press rounded-full px-4 py-2 text-xs font-bold text-white disabled:opacity-40 sm:mt-5"
        >
          {saved ? "Saved" : busy ? "Saving…" : "Save"}
        </button>
      </div>
    </li>
  );
}

function SongRow({ song, onChanged }: { song: StoredTrack; onChanged: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist);
  const coverUrl = song.coverUrl || "";
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = title.trim() !== song.title || artist.trim() !== song.artist;

  const save = async () => {
    if (!title.trim() || !artist.trim()) { toast.error("Title and artist cannot be empty."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/tracks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: song.id, title: title.trim(), artist: artist.trim() }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Could not save the song.");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast.success(`Song saved — ${title.trim()}`);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the song.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await toast.confirm({ message: `Delete "${song.title}" from Wavvy? This cannot be undone.`, confirmLabel: "Delete song" }))) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/tracks?id=${encodeURIComponent(song.id)}`, { method: "DELETE" });
      if (!res.ok) { toast.error("Could not delete the song."); return; }
      toast.success(`Song deleted — ${song.title}`);
      onChanged();
    } catch {
      toast.error("Could not delete the song. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-2xl border border-[color:var(--border)] bg-white/[0.02] p-3.5">
      <div className="flex items-center gap-3">
        <div
          className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl text-white"
          style={{ background: "var(--accent)" }}
          aria-hidden
        >
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverUrl} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="font-display text-lg font-extrabold">{song.title.charAt(0)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-white">{song.title}</p>
          <p className="truncate text-xs text-[color:var(--muted)]">
            {song.artist} · {song.mood}
            {song.album ? ` · ${song.album}` : ""} ·{" "}
            {song.audioUrl.includes(".blob.vercel-storage.com/") ? "Uploaded file" : "URL"} · {song.lyrics.length} lyric lines
          </p>
          {song.addedBy && (
            <p className="truncate text-xs text-[color:var(--muted-2)]">
              Added by {song.addedBy.name}
              {song.addedBy.email ? ` · ${song.addedBy.email}` : ""}
              {song.addedBy.id ? ` · ${song.addedBy.id}` : ""}
            </p>
          )}
        </div>
        <button
          onClick={remove}
          disabled={busy}
          aria-label={`Delete ${song.title}`}
          className="shrink-0 rounded-full p-2 text-[color:var(--muted-2)] transition-colors hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-50"
        >
          <Trash2 className="h-[18px] w-[18px]" />
        </button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Edit title"
          placeholder="Title"
          className="rounded-lg border border-[color:var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent)] focus:outline-none"
        />
        <input
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          aria-label="Edit artist"
          placeholder="Artist"
          className="rounded-lg border border-[color:var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent)] focus:outline-none"
        />
        <button
          onClick={save}
          disabled={!dirty || busy}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
            saved
              ? "bg-emerald-500/15 text-emerald-300"
              : dirty
                ? "accent-grad text-white"
                : "bg-[var(--surface)] text-[color:var(--muted-2)]"
          }`}
        >
          {saved ? <Check className="h-4 w-4" /> : null}
          {saved ? "Saved" : "Save"}
        </button>
      </div>
    </li>
  );
}
