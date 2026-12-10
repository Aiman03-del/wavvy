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
  Radio,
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
import { matchesSearch } from "@/lib/search";
import { artistSlug } from "@/lib/artists";
import { songPath } from "@/lib/seo";

const NAV = [
  { icon: Home, label: "Home", href: "/" },
  { icon: Radio, label: "For You", href: "/for-you" },
  { icon: Flame, label: "All Songs", href: "/trending" },
  { icon: Users, label: "Artists", href: "/artists" },
  { icon: Library, label: "Library", href: "/library" },
  { icon: Sparkles, label: "Ask AI", href: "/agent" },
];
const BOTTOM_NAV = NAV;

/** Single-line song title that scrolls (marquee) only when it overflows. */
function MarqueeTitle({ text }: { text: string }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const measure = () => {
      const box = boxRef.current;
      const inner = textRef.current;
      const first = inner?.firstElementChild as HTMLElement | null;
      if (box && first) setOverflow(Math.max(first.scrollWidth, first.offsetWidth) > box.clientWidth + 4);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text]);
  return (
    <span ref={boxRef} className="marquee-box block overflow-hidden whitespace-nowrap">
      <span ref={textRef} className={overflow ? "marquee-track" : "block truncate"}>
        <span>{text}</span>
        {overflow && <span aria-hidden="true" className="marquee-gap">{text}</span>}
      </span>
    </span>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const player = usePlayer();
  const lib = useLibrary();
  const { tracks, track, artists, user, setUser, myPlaylists, setMyPlaylists, liked, toggleLike, showNotice, createPlaylist, menuTrack, setMenuTrack, toggle, playTrack } = lib;
  const { playing, time, duration, volume, muted, shuffle, repeat } = player;
  const { setVolume, setMuted, setShuffle, setRepeat } = player;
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
        background: "var(--border)",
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
      <Search className="pointer-events-none absolute left-3.5 top-[21px] h-4.5 w-4.5 -translate-y-1/2 text-[color:var(--muted)]" />
      <input
        type="search"
        enterKeyHint="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onFocus={() => setSearchFocus(true)}
        onBlur={() => window.setTimeout(() => setSearchFocus(false), 180)}
        placeholder="Search songs, artists…"
        aria-label="Search songs and artists"
        className="w-full rounded-md border border-[color:var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none"
      />
      {searchFocus && searchQuery && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-[color:var(--border)] bg-[var(--surface-2)] p-1.5 shadow-xl md:left-auto md:right-0 md:w-[360px]">
          {artistHits.map((a) => (
            <button
              key={a.name}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setSearchFocus(false); router.push(`/artist/${artistSlug(a.name)}`); }}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--surface-hover)]"
            >
              <Users className="h-4 w-4 shrink-0 text-[color:var(--muted)]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{a.name}</span>
                <span className="block text-xs text-[color:var(--muted)]">Artist · {a.count} song{a.count === 1 ? "" : "s"}</span>
              </span>
            </button>
          ))}
          {songHits.map((t, i) => (
            <div key={t.id} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[var(--surface-hover)]">
              <Link
                prefetch={false}
                href={songPath(t)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setSearchFocus(false)}
                aria-label={`Open ${t.title} by ${t.artist}`}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <Cover track={t} className="aspect-video h-9 shrink-0 rounded-sm" letterClass="hidden" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-white">{t.title}</span>
                  <span className="block truncate text-xs text-[color:var(--muted)]">{t.artist}</span>
                </span>
              </Link>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { setSearchFocus(false); playTrack(songHits, i); }}
                aria-label={`Play ${t.title} by ${t.artist}`}
                title="Play"
                className="btn-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
                style={{ background: "var(--accent)" }}
              >
                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
              </button>
            </div>
          ))}
          {!songHits.length && !artistHits.length && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { setSearchFocus(false); router.push(`/agent?q=${encodeURIComponent(searchQuery)}`); }}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left hover:bg-[var(--surface-hover)]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[color:var(--accent2)]" />
              <span className="text-sm text-white">Not in Wavvy — <b>Ask AI</b> to find &ldquo;{searchQuery}&rdquo;</span>
            </button>
          )}
          {(songHits.length > 0 || artistHits.length > 0) && (
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              className="mt-1 w-full rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-[color:var(--accent2)] hover:bg-[var(--surface-hover)]"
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
      <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[var(--bg)]">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-[68px] items-center gap-3">
            <Link prefetch={false} href="/" className="flex shrink-0 items-center" aria-label="Wavvy home">
              <Logo markClass="h-8 w-12" />
            </Link>

            <nav
              aria-label="Primary"
              className="mx-auto hidden items-center gap-1 rounded-full border border-[color:var(--border)] bg-[var(--surface)] p-1 lg:flex"
            >
              {NAV.map((item) => (
                <Link
                  prefetch={false}
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive(item.href) ? "text-white" : "text-[color:var(--muted)] hover:bg-[var(--surface)] hover:text-white"
                  }`}
                  style={isActive(item.href) ? { background: "var(--accent)" } : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-3 lg:ml-0">
              {searchForm("relative hidden w-[190px] md:block xl:w-[250px]")}
              {user ? (
                <div ref={menuRef} className="relative shrink-0">
                  <button
                    onClick={() => setMenuOpen((v) => !v)}
                    className="btn-press grid h-10 w-10 place-items-center rounded-full text-sm font-bold text-white ring-2 ring-[color:var(--border)]"
                    style={{ background: "var(--accent)" }}
                    title={`${user.name} (${user.email})`}
                    aria-label="Your account menu"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </button>
                  {menuOpen && (
                    <div role="menu" className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-[color:var(--border)] bg-[var(--surface)] p-1.5">
                      <div className="border-b border-[color:var(--border)] px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-white">{user.name}</p>
                        <p className="truncate text-xs text-[color:var(--muted)]">{user.email}</p>
                      </div>
                      <Link prefetch={false} href="/profile" role="menuitem" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-white hover:bg-[var(--surface-hover)]">
                        <UserRound className="h-4 w-4 text-[color:var(--muted)]" /> Profile
                      </Link>
                      <Link prefetch={false} href="/settings" role="menuitem" className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-white hover:bg-[var(--surface-hover)]">
                        <Settings className="h-4 w-4 text-[color:var(--muted)]" /> Settings
                      </Link>
                      <button onClick={logout} role="menuitem" className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-white hover:bg-[var(--surface-hover)]">
                        <LogOut className="h-4 w-4 text-[color:var(--muted)]" /> Log out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link prefetch={false} href="/register?next=/" className="hidden shrink-0 text-sm font-semibold text-[color:var(--muted)] hover:text-white sm:block">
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
        <div className="hidden border-t border-[color:var(--border)] lg:block">
          <div className="no-scrollbar mx-auto flex w-full max-w-[1440px] items-center gap-2 overflow-x-auto px-6 py-2 lg:px-8">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--muted-2)]">
              Playlists
            </span>
            {myPlaylists.map((p) => (
              <Link
                prefetch={false}
                key={p.id}
                href={`/playlist/${p.id}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-[color:var(--border)] bg-[var(--surface)] py-1 pl-1 pr-3 text-[13px] font-medium text-white hover:bg-[var(--surface)]"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--surface-3)]">
                  <ListMusic className="h-3.5 w-3.5 text-[color:var(--muted)]" />
                </span>
                {p.name}
                <span className="text-xs text-[color:var(--muted-2)]">{p.songIds.length}</span>
              </Link>
            ))}
            <button
              onClick={() => createPlaylist()}
              className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[color:var(--border-strong)] px-3 py-1.5 text-[13px] font-medium text-[color:var(--muted)] hover:border-[color:var(--accent2)] hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" /> New playlist
            </button>
            {!user && (
              <Link prefetch={false} href="/login?next=/library" className="shrink-0 text-[13px] text-[color:var(--muted)] hover:text-white">
                Log in to create playlists
              </Link>
            )}
            <span className="mx-1 h-4 w-px shrink-0 bg-white/10" aria-hidden />
            {playlists.map((p) => (
              <Link
                prefetch={false}
                key={p.name}
                href={`/trending?mood=${p.mood}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-[color:var(--border)] bg-[var(--surface)] py-1 pl-1 pr-3 text-[13px] font-medium text-white hover:bg-[var(--surface)]"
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
      <main className="mx-auto w-full max-w-[1440px] px-4 pb-[236px] sm:px-6 lg:px-8 lg:pb-[160px]">
        {children}
      </main>

      {/* ---------- Floating pill player (desktop) ---------- */}
      <div className="fixed bottom-5 left-1/2 z-40 hidden w-[min(1120px,calc(100%-2.5rem))] -translate-x-1/2 lg:block">
        <div className="grid grid-cols-[1fr_1.35fr_1fr] items-center gap-4 rounded-full border border-[color:var(--border)] bg-[var(--surface-2)] px-7 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link prefetch={false} href={track.id !== "empty" ? songPath(track) : "/trending"} aria-label={`Open ${track.title}`} title="Open song" className="shrink-0">
              <Cover track={track} className="aspect-video h-11 rounded-sm" letterClass="hidden" />
            </Link>
            <div className="min-w-0">
              <Link prefetch={false} href={track.id !== "empty" ? songPath(track) : "/trending"} className="block truncate text-sm font-semibold text-white hover:underline">{track.title}</Link>
              <p className="truncate text-xs text-[color:var(--muted)]">{track.artist}</p>
            </div>
            <button onClick={() => toggleLike(track.id)} aria-label="Like current track" className="shrink-0 p-1.5">
              <Heart className={`h-4 w-4 ${liked.has(track.id) ? "fill-[color:var(--accent2)] text-[color:var(--accent2)]" : "text-[color:var(--muted)] hover:text-white"}`} />
            </button>
            {playing && <EqBars className="h-3.5 shrink-0" />}
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShuffle((v) => !v)}
                aria-label="Shuffle"
                className={`relative p-1 transition-colors ${shuffle ? "text-[color:var(--accent2)]" : "text-[color:var(--muted)] hover:text-white"}`}
              >
                <Shuffle className="h-4 w-4" />
                {shuffle && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full" style={{ background: "var(--accent)" }} />}
              </button>
              <button onClick={player.prev} aria-label="Previous track" className="p-1 text-[color:var(--muted)] transition-colors hover:text-white">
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
              <button onClick={player.next} aria-label="Next track" className="p-1 text-[color:var(--muted)] transition-colors hover:text-white">
                <SkipForward className="h-5 w-5 fill-current" />
              </button>
              <button
                onClick={() => setRepeat((v) => !v)}
                aria-label="Repeat"
                className={`relative p-1 transition-colors ${repeat ? "text-[color:var(--accent2)]" : "text-[color:var(--muted)] hover:text-white"}`}
              >
                <Repeat className="h-4 w-4" />
                {repeat && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full" style={{ background: "var(--accent)" }} />}
              </button>
            </div>
            <div className="flex w-full max-w-[500px] items-center gap-2">
              <span className="w-10 text-right text-[11px] tabular-nums text-[color:var(--muted)]">{fmt(time)}</span>
              {seekBar("min-w-0 flex-1")}
              <span className="w-10 text-[11px] tabular-nums text-[color:var(--muted)]">{fmt(duration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1">
            <span className="relative">
              <button
                onClick={() => setMenuTrack(menuTrack?.id === track.id ? null : track)}
                aria-label="Add to playlist"
                className="p-2 text-[color:var(--muted)] transition-colors hover:text-white"
              >
                <ListPlus className="h-4 w-4" />
              </button>
              {menuTrack?.id === track.id && <PlaylistMenu song={track} />}
            </span>
            <Link prefetch={false} href={track.id !== "empty" ? `${songPath(track)}#lyrics` : "/trending"} aria-label="Lyrics" className="p-2 text-[color:var(--muted)] transition-colors hover:text-white">
              <Mic2 className="h-4 w-4" />
            </Link>
            <Link prefetch={false} href="/trending" aria-label="Queue" className="p-2 text-[color:var(--muted)] transition-colors hover:text-white">
              <ListMusic className="h-4 w-4" />
            </Link>
            <button onClick={() => setMuted((v) => !v)} aria-label={muted ? "Unmute" : "Mute"} className="p-2 text-[color:var(--muted)] transition-colors hover:text-white">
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
                background: "var(--border)",
              }}
            />
          </div>
        </div>
      </div>

      {/* ---------- Floating mini player (mobile / tablet) ---------- */}
      <div className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 rounded-[22px] border border-[color:var(--border)] bg-[var(--surface-2)] px-3 pb-1.5 pt-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.45)] lg:hidden">
        <div className="flex items-center gap-2.5">
          <Link prefetch={false} href={track.id !== "empty" ? songPath(track) : "/trending"} aria-label={`Open ${track.title}`} title="Open song" className="shrink-0">
            <Cover track={track} className="aspect-video h-10 rounded-lg" letterClass="hidden" />
          </Link>
          <Link prefetch={false} href={track.id !== "empty" ? songPath(track) : "/trending"} className="min-w-0 flex-1 text-left text-[15px] font-semibold leading-tight text-white">
            <MarqueeTitle key={track.id} text={track.title} />
          </Link>
          {playing && <EqBars className="h-3.5 shrink-0" />}
          <button
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="btn-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
            style={{ background: "var(--accent)" }}
          >
            {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => toggleLike(track.id)} aria-label="Like current track" className="grid h-11 w-11 shrink-0 place-items-center">
            <Heart className={`h-5 w-5 ${liked.has(track.id) ? "fill-[color:var(--accent2)] text-[color:var(--accent2)]" : "text-[color:var(--muted)]"}`} />
          </button>
          <button onClick={player.prev} aria-label="Previous track" className="grid h-11 w-11 shrink-0 place-items-center text-white">
            <SkipBack className="h-6 w-6 fill-current" />
          </button>
          <button onClick={player.next} aria-label="Next track" className="grid h-11 w-11 shrink-0 place-items-center text-white">
            <SkipForward className="h-6 w-6 fill-current" />
          </button>
          <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-[color:var(--muted)]">{fmt(time)}</span>
          {seekBar("min-w-0 flex-1")}
          <span className="w-8 shrink-0 text-[10px] tabular-nums text-[color:var(--muted)]">{fmt(duration)}</span>
        </div>
      </div>

      {/* ---------- Floating pill bottom nav (mobile / tablet) ---------- */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-40 grid grid-cols-6 rounded-full border border-[color:var(--border)] bg-[var(--bg)] px-1.5 py-1 lg:hidden"
      >
        {BOTTOM_NAV.map((item) => (
          <Link
            prefetch={false}
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold ${
              isActive(item.href) ? "bg-[var(--surface)] text-[color:var(--accent2)]" : "text-[color:var(--muted)]"
            }`}
          >
            <item.icon className="h-5 w-5" strokeWidth={isActive(item.href) ? 2.4 : 2} />
            {item.label}
          </Link>
        ))}
      </nav>
      {/* keep tracks referenced for tree-shaking clarity */}
      <span className="hidden">{tracks.length}</span>
    </div>
  );
}
