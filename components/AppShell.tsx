"use client";

/**
 * App shell shared by every page: top navigation bar (logo left, nav
 * centre, search + profile right), playlist chip strip, floating pill
 * player on desktop, floating mini player + pill bottom nav on mobile.
 * The player itself lives in the root layout (PlayerProvider), so music
 * keeps playing across all pages.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AudioLines,
  Flame,
  Heart,
  Home,
  Library,
  ListMusic,
  ListPlus,
  Mic2,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  LogOut,
  Settings,
  UserRound,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { playlists } from "@/lib/tracks";
import Cover, { EqBars } from "@/components/Cover";
import Logo from "@/components/Logo";
import { PlaylistMenu, fmt, useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";
import ShareButton from "@/components/ShareButton";
import { matchesSearch } from "@/lib/search";
import { artistSlug } from "@/lib/artists";

const THEMES = [
  { id: "blue", label: "Blue", dot: "#2f7fb3" },
  { id: "green", label: "Green", dot: "#1a9e54" },
  { id: "violet", label: "Violet", dot: "#7c5cd6" },
  { id: "rose", label: "Rose", dot: "#d63a52" },
  { id: "orange", label: "Orange", dot: "#d96c1e" },
];

const NAV = [
  { icon: Home, label: "Home", href: "/" },
  { icon: Flame, label: "Trending", href: "/trending" },
  { icon: Users, label: "Artists", href: "/artists" },
  { icon: Library, label: "Library", href: "/library" },
  { icon: Sparkles, label: "Wavvy AI", href: "/agent" },
  { icon: AudioLines, label: "Lyrics", href: "/lyrics" },
];
const BOTTOM_NAV = [NAV[0], NAV[1], NAV[3], NAV[4], NAV[5]];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const player = usePlayer();
  const lib = useLibrary();
  const { tracks, track, artists, user, setUser, myPlaylists, setMyPlaylists, liked, toggleLike, notice, showNotice, createPlaylist, menuTrack, setMenuTrack, toggle, playTrack } = lib;
  const { playing, time, duration, volume, muted, shuffle, repeat } = player;
  const { setVolume, setMuted, setShuffle, setRepeat } = player;
  const [theme, setTheme] = useState("blue");
  const [search, setSearch] = useState("");
  const [searchFocus, setSearchFocus] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);
  const logout = async () => {
    setMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null); setMyPlaylists([]);
    try { localStorage.removeItem("wavvy-logged-in"); } catch {}
    showNotice("Logged out");
    router.push("/");
  };

  useEffect(() => {
    const saved = localStorage.getItem("wavvy-theme");
    if (saved) setTheme(saved);
  }, []);
  const applyTheme = (id: string) => {
    setTheme(id);
    document.documentElement.setAttribute("data-theme", id);
    try {
      localStorage.setItem("wavvy-theme", id);
    } catch {}
  };

  /* Quiet GSAP reveals + Lenis smooth scroll, re-run per route.
     Lazy-loaded after idle so they never block first paint on slow
     mobile data, and skipped entirely on Data Saver / 2G. */
  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = conn?.saveData || /^(slow-)?2g$/.test(conn?.effectiveType || "");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (slow || reduced) return;
    const start = async () => {
      const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      const ctx = gsap.context(() => {
        gsap.from("[data-fade]", { y: 12, opacity: 0, duration: 0.55, stagger: 0.06, ease: "power2.out" });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            y: 16,
            opacity: 0,
            duration: 0.55,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 92%" },
          });
        });
      });
      cleanup = () => {
        ctx.revert();
        gsap.ticker.remove(raf);
        lenis.destroy();
      };
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => void start(), { timeout: 2500 })
      : window.setTimeout(() => void start(), 1200);
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle as number);
      cleanup?.();
    };
  }, [pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const themeDots = (size = "h-5 w-5") => (
    <div className="flex items-center gap-2" role="group" aria-label="Accent colour">
      {THEMES.map((t) => (
        <button
          key={t.id}
          onClick={() => applyTheme(t.id)}
          aria-label={`${t.label} accent`}
          title={t.label}
          className={`${size} rounded-full ${
            theme === t.id ? "ring-2 ring-[#d7e6f2] ring-offset-2 ring-offset-[#06162b]" : "opacity-70 hover:opacity-100"
          }`}
          style={{ background: t.dot }}
        />
      ))}
    </div>
  );

  const seekBar = (className: string) => (
    <input
      type="range"
      min={0}
      max={duration || 0}
      step={0.1}
      value={Math.min(time, duration || 0)}
      onChange={(e) => player.seek(Number(e.target.value))}
      aria-label="Seek"
      className={className}
      style={{
        background: "#22405f",
      }}
    />
  );

  const searchQuery = search.trim();
  const songHits = searchQuery
    ? tracks.filter((t) => matchesSearch(searchQuery, t.title, t.artist, t.album)).slice(0, 6)
    : [];
  const artistHits = searchQuery
    ? artists.filter((a) => matchesSearch(searchQuery, a.name)).slice(0, 3)
    : [];

  const searchForm = (className: string) => (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        setSearchFocus(false);
        router.push(searchQuery ? `/trending?q=${encodeURIComponent(searchQuery)}` : "/trending");
      }}
    >
      <Search className="pointer-events-none absolute left-3.5 top-[21px] h-4.5 w-4.5 -translate-y-1/2 text-[#a8bed8]" />
      <input
        type="search"
        enterKeyHint="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onFocus={() => setSearchFocus(true)}
        onBlur={() => window.setTimeout(() => setSearchFocus(false), 180)}
        placeholder="Search songs, artists…"
        aria-label="Search songs and artists"
        className="w-full rounded-md border border-[#22405f] bg-[#10263f] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[#7f97b5] focus:border-[var(--accent2)] focus:outline-none"
      />
      {searchFocus && searchQuery && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-[#22405f] bg-[#0e2438] p-1.5 shadow-xl md:left-auto md:right-0 md:w-[360px]">
          {artistHits.map((a) => (
            <button
              key={a.name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setSearchFocus(false); router.push(`/artist/${artistSlug(a.name)}`); }}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-[#14304d]"
            >
              <Users className="h-4 w-4 shrink-0 text-[#a8bed8]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{a.name}</span>
                <span className="block text-xs text-[#a8bed8]">Artist · {a.count} song{a.count === 1 ? "" : "s"}</span>
              </span>
            </button>
          ))}
          {songHits.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setSearchFocus(false); playTrack(songHits, i); }}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-[#14304d]"
            >
              <Cover track={t} className="aspect-video h-9 shrink-0 rounded-sm" letterClass="hidden" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{t.title}</span>
                <span className="block truncate text-xs text-[#a8bed8]">{t.artist}</span>
              </span>
              <Play className="h-4 w-4 shrink-0 text-[#a8bed8]" />
            </button>
          ))}
          {!songHits.length && !artistHits.length && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setSearchFocus(false); router.push(`/agent?q=${encodeURIComponent(searchQuery)}`); }}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left hover:bg-[#14304d]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent2)]" />
              <span className="text-sm text-white">Not in Wavvy — <b>Ask AI</b> to find &ldquo;{searchQuery}&rdquo;</span>
            </button>
          )}
          {(songHits.length > 0 || artistHits.length > 0) && (
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              className="mt-1 w-full rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-[var(--accent2)] hover:bg-[#14304d]"
            >
              See all results for &ldquo;{searchQuery}&rdquo;
            </button>
          )}
        </div>
      )}
    </form>
  );

  return (
    <div className="min-h-screen">
      {/* ---------- Top navigation bar ---------- */}
      <header className="sticky top-0 z-40 border-b border-[#22405f] bg-[#0b1c30]">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-[68px] items-center gap-3">
            <Link prefetch={false} href="/" className="flex shrink-0 items-center" aria-label="Wavvy home">
              <Logo markClass="h-8 w-12" />
            </Link>

            <nav
              aria-label="Primary"
              className="mx-auto hidden items-center gap-1 rounded-full border border-[#22405f] bg-[#10263f] p-1 lg:flex"
            >
              {NAV.map((item) => (
                <Link
                  prefetch={false}
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive(item.href) ? "text-white" : "text-[#a8bed8] hover:bg-[#10263f] hover:text-white"
                  }`}
                  style={isActive(item.href) ? { background: "var(--accent)" } : undefined}
                >
                  <item.icon className="h-4 w-4" strokeWidth={isActive(item.href) ? 2.4 : 2} />
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-3 lg:ml-0">
              {searchForm("relative hidden w-[190px] md:block xl:w-[250px]")}
              <div className="hidden xl:block">{themeDots("h-4 w-4")}</div>
              {user ? (
                <div ref={menuRef} className="relative shrink-0">
                  <button
                    onClick={() => setMenuOpen((v) => !v)}
                    className="btn-press grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white ring-2 ring-[#22405f]"
                    style={{ background: "var(--accent)" }}
                    title={`${user.name} (${user.email})`}
                    aria-label="Your account menu"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </button>
                  {menuOpen && (
                    <div role="menu" className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-[#22405f] bg-[#102c4f] p-1.5">
                      <div className="border-b border-[#22405f] px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-white">{user.name}</p>
                        <p className="truncate text-xs text-[#a8bed8]">{user.email}</p>
                      </div>
                      <Link prefetch={false} href="/profile" role="menuitem" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-white hover:bg-[#14304d]">
                        <UserRound className="h-4 w-4 text-[#a8bed8]" /> Profile
                      </Link>
                      <Link prefetch={false} href="/settings" role="menuitem" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-white hover:bg-[#14304d]">
                        <Settings className="h-4 w-4 text-[#a8bed8]" /> Settings
                      </Link>
                      <button onClick={logout} role="menuitem" className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-white hover:bg-[#14304d]">
                        <LogOut className="h-4 w-4 text-[#a8bed8]" /> Log out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link prefetch={false} href="/register?next=/" className="hidden shrink-0 text-sm font-semibold text-[#a8bed8] hover:text-white sm:block">
                    Sign up
                  </Link>
                  <Link
                    prefetch={false}
                    href="/login?next=/"
                    className="btn-press shrink-0 rounded-full px-4 py-2 text-sm font-bold text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* search row on small screens */}
          <div className="pb-3 md:hidden">{searchForm("relative")}</div>
        </div>

        {/* playlist chip strip (desktop) — replaces the old sidebar list */}
        <div className="hidden border-t border-[#22405f] lg:block">
          <div className="no-scrollbar mx-auto flex w-full max-w-[1440px] items-center gap-2 overflow-x-auto px-6 py-2 lg:px-8">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7f97b5]">
              Playlists
            </span>
            {myPlaylists.map((p) => (
              <Link
                prefetch={false}
                key={p.id}
                href={`/playlist/${p.id}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-[#22405f] bg-[#10263f] py-1 pl-1 pr-3 text-[13px] font-medium text-white hover:bg-[#10263f]"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#17365f]">
                  <ListMusic className="h-3.5 w-3.5 text-[#a8bed8]" />
                </span>
                {p.name}
                <span className="text-xs text-[#7f97b5]">{p.songIds.length}</span>
              </Link>
            ))}
            <button
              onClick={() => createPlaylist()}
              className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[#2c4f73] px-3 py-1.5 text-[13px] font-medium text-[#a8bed8] hover:border-[#7fb6d4] hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" /> New playlist
            </button>
            {!user && (
              <Link prefetch={false} href="/login?next=/library" className="shrink-0 text-[13px] text-[#a8bed8] hover:text-white">
                Log in to create playlists
              </Link>
            )}
            <span className="mx-1 h-4 w-px shrink-0 bg-white/10" aria-hidden />
            {playlists.map((p) => (
              <Link
                prefetch={false}
                key={p.name}
                href={`/trending?mood=${p.mood}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-[#22405f] bg-[#10263f] py-1 pl-1 pr-3 text-[13px] font-medium text-white hover:bg-[#10263f]"
              >
                <span
                  className="h-6 w-6 shrink-0 rounded-full"
                  style={{ background: p.gradient }}
                />
                {p.name}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* ---------- Main ---------- */}
      <main className="mx-auto w-full max-w-[1440px] px-4 pb-[200px] sm:px-6 lg:px-8 lg:pb-[160px]">
        {children}
      </main>

      {/* ---------- Floating pill player (desktop) ---------- */}
      <div className="fixed bottom-5 left-1/2 z-40 hidden w-[min(1120px,calc(100%-2.5rem))] -translate-x-1/2 lg:block">
        <div className="grid grid-cols-[1fr_1.35fr_1fr] items-center gap-4 rounded-full border border-[#22405f] bg-[#0e2438] px-7 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Cover track={track} className="aspect-video h-11 rounded-sm" letterClass="hidden" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{track.title}</p>
              <p className="truncate text-xs text-[#a8bed8]">{track.artist}</p>
            </div>
            <button onClick={() => toggleLike(track.id)} aria-label="Like current track" className="shrink-0 p-1.5">
              <Heart className={`h-4 w-4 ${liked.has(track.id) ? "fill-[var(--accent2)] text-[var(--accent2)]" : "text-[#a8bed8] hover:text-white"}`} />
            </button>
            {track.id !== "empty" && <ShareButton track={track} iconClassName="h-4 w-4" />}
            {playing && <EqBars className="h-3.5 shrink-0" />}
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShuffle((v) => !v)}
                aria-label="Shuffle"
                className={`relative p-1 transition-colors ${shuffle ? "text-[var(--accent2)]" : "text-[#a8bed8] hover:text-white"}`}
              >
                <Shuffle className="h-4 w-4" />
                {shuffle && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full" style={{ background: "var(--accent)" }} />}
              </button>
              <button onClick={player.prev} aria-label="Previous track" className="p-1 text-[#a8bed8] transition-colors hover:text-white">
                <SkipBack className="h-5 w-5 fill-current" />
              </button>
              <button
                onClick={toggle}
                aria-label={playing ? "Pause" : "Play"}
                className="btn-press grid h-10 w-10 place-items-center rounded-full text-white hover:"
                style={{ background: "var(--accent)" }}
              >
                {playing ? <Pause className="h-4.5 w-4.5 fill-current" /> : <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />}
              </button>
              <button onClick={player.next} aria-label="Next track" className="p-1 text-[#a8bed8] transition-colors hover:text-white">
                <SkipForward className="h-5 w-5 fill-current" />
              </button>
              <button
                onClick={() => setRepeat((v) => !v)}
                aria-label="Repeat"
                className={`relative p-1 transition-colors ${repeat ? "text-[var(--accent2)]" : "text-[#a8bed8] hover:text-white"}`}
              >
                <Repeat className="h-4 w-4" />
                {repeat && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full" style={{ background: "var(--accent)" }} />}
              </button>
            </div>
            <div className="flex w-full max-w-[500px] items-center gap-2">
              <span className="w-10 text-right text-[11px] tabular-nums text-[#a8bed8]">{fmt(time)}</span>
              {seekBar("min-w-0 flex-1")}
              <span className="w-10 text-[11px] tabular-nums text-[#a8bed8]">{fmt(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1">
            <span className="relative">
              <button
                onClick={() => setMenuTrack(menuTrack?.id === track.id ? null : track)}
                aria-label="Add to playlist"
                className="p-2 text-[#a8bed8] transition-colors hover:text-white"
              >
                <ListPlus className="h-4 w-4" />
              </button>
              {menuTrack?.id === track.id && <PlaylistMenu song={track} />}
            </span>
            <Link prefetch={false} href="/lyrics" aria-label="Lyrics" className="p-2 text-[#a8bed8] transition-colors hover:text-white">
              <Mic2 className="h-4 w-4" />
            </Link>
            <Link prefetch={false} href="/trending" aria-label="Queue" className="p-2 text-[#a8bed8] transition-colors hover:text-white">
              <ListMusic className="h-4 w-4" />
            </Link>
            <button onClick={() => setMuted((v) => !v)} aria-label={muted ? "Unmute" : "Mute"} className="p-2 text-[#a8bed8] transition-colors hover:text-white">
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setVolume(Number(e.target.value));
                setMuted(false);
              }}
              aria-label="Volume"
              className="w-24"
              style={{
                background: "#22405f",
              }}
            />
          </div>
        </div>
      </div>

      {/* ---------- Floating mini player (mobile / tablet) ---------- */}
      <div className="fixed inset-x-3 bottom-[calc(88px+env(safe-area-inset-bottom))] z-40 rounded-full border border-[#22405f] bg-[#0e2438] px-3 pb-2.5 pt-2 lg:hidden">
        <div className="px-6">{seekBar("block w-full")}</div>
        <div className="mt-1.5 flex items-center gap-2.5">
          <Cover track={track} className="aspect-video h-9 rounded-sm" letterClass="hidden" />
          <Link prefetch={false} href="/lyrics" className="min-w-0 flex-1 text-left">
            <span className="block truncate text-sm font-semibold text-white">{track.title}</span>
            <span className="block truncate text-xs text-[#a8bed8]">{track.artist}</span>
          </Link>
          <button onClick={() => toggleLike(track.id)} aria-label="Like current track" className="shrink-0 p-1.5">
            <Heart className={`h-5 w-5 ${liked.has(track.id) ? "fill-[var(--accent2)] text-[var(--accent2)]" : "text-[#a8bed8]"}`} />
          </button>
          {track.id !== "empty" && <ShareButton track={track} iconClassName="h-5 w-5" className="!h-9 !w-7" />}
          <button onClick={player.prev} aria-label="Previous track" className="shrink-0 p-1.5 text-white">
            <SkipBack className="h-6 w-6 fill-current" />
          </button>
          <button
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="btn-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
            style={{ background: "var(--accent)" }}
          >
            {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>
          <button onClick={player.next} aria-label="Next track" className="shrink-0 p-1.5 text-white">
            <SkipForward className="h-6 w-6 fill-current" />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className="fixed bottom-48 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-bold text-white lg:bottom-32"
          style={{ background: "var(--accent)" }}
        >
          {notice}
        </div>
      )}

      {/* ---------- Floating pill bottom nav (mobile / tablet) ---------- */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 grid grid-cols-5 rounded-full border border-[#22405f] bg-[#0b1c30] px-1.5 py-1.5 lg:hidden"
      >
        {BOTTOM_NAV.map((item) => (
          <Link
            prefetch={false}
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold ${
              isActive(item.href) ? "bg-[#10263f] text-[var(--accent2)]" : "text-[#a8bed8]"
            }`}
          >
            <item.icon className="h-5.5 w-5.5" strokeWidth={isActive(item.href) ? 2.4 : 2} />
            {item.label.replace("Wavvy ", "")}
          </Link>
        ))}
      </nav>
      {/* keep tracks referenced for tree-shaking clarity */}
      <span className="hidden">{tracks.length}</span>
    </div>
  );
}
