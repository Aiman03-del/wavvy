"use client";

/**
 * Trending — chart page. Editorial masthead, top-3 featured cards,
 * then the ranked chart (20 per page) with mood chips + search + sort.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Pause, Play, Search, TrendingUp } from "lucide-react";
import AppShell from "@/components/AppShell";
import Cover, { EqBars } from "@/components/Cover";
import Pagination from "@/components/Pagination";
import SortSelect from "@/components/SortSelect";
import TrackRow, { SongActions, TrackTableHead } from "@/components/TrackRow";
import { useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";
import { slugify } from "@/lib/artists";
import { matchesSearch } from "@/lib/search";
import type { Track } from "@/lib/tracks";
import { songPath } from "@/lib/seo";

const MOODS = ["All", "Chill", "Happy", "Sad", "Party", "Focus"];
const PER_PAGE = 20;
type SortKey = "trending" | "name" | "artist" | "newest" | "duration-asc" | "duration-desc";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "trending", label: "Trending" },
  { value: "name", label: "Name A–Z" },
  { value: "artist", label: "Artist A–Z" },
  { value: "newest", label: "Newest first" },
  { value: "duration-asc", label: "Shortest first" },
  { value: "duration-desc", label: "Longest first" },
];

/** One of the top-3 featured chart cards. */
function FeaturedCard({ t, rank, list, big = false }: { t: Track; rank: number; list: Track[]; big?: boolean }) {
  const player = usePlayer();
  const { track, playTrack, toggle } = useLibrary();
  const isCurrent = t.id === track.id && Boolean(player.current);
  const playing = isCurrent && player.playing;
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-md border bg-[var(--surface-2)] ${
        isCurrent ? "border-[color:var(--accent)]" : "border-[color:var(--border)]"
      } ${big ? "sm:col-span-2 lg:col-span-1 lg:row-span-2" : ""}`}
    >
      <div className="relative">
        <Link prefetch={false} href={songPath(t)} aria-label={`Open ${t.title} by ${t.artist}`} className="block">
          <Cover track={t} className={`w-full ${big ? "aspect-video lg:aspect-[4/3]" : "aspect-video"}`} letterClass="hidden" />
        </Link>
        <button
          onClick={() => (isCurrent ? toggle() : playTrack(list, list.indexOf(t)))}
          aria-label={`${playing ? "Pause" : "Play"} ${t.title} by ${t.artist}`}
          title={playing ? "Pause" : "Play"}
          className={`btn-press absolute bottom-3 right-3 grid place-items-center rounded-full text-white shadow-lg transition-transform group-hover:scale-105 ${
            big ? "h-14 w-14" : "h-11 w-11"
          }`}
          style={{ background: "var(--accent)" }}
        >
          {playing ? (
            <Pause className={`${big ? "h-6 w-6" : "h-5 w-5"} fill-current`} />
          ) : (
            <Play className={`${big ? "ml-1 h-6 w-6" : "ml-0.5 h-5 w-5"} fill-current`} />
          )}
        </button>
        {playing && (
          <span className="absolute left-3 top-3 rounded-sm bg-black/55 px-2 py-1">
            <EqBars className="h-3.5" />
          </span>
        )}
      </div>
      <div className="flex flex-1 items-start gap-3 p-4">
        <span
          aria-hidden
          className={`font-display font-semibold leading-none ${big ? "text-6xl" : "text-5xl"}`}
          style={{ color: "var(--accent2)" }}
        >
          {rank}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--muted)]">
            No. {rank} this week{t.mood ? ` · ${t.mood}` : ""}
          </p>
          <h3 className={`mt-1 break-words font-display font-semibold leading-snug text-white ${big ? "text-2xl sm:text-3xl" : "text-xl"}`}>
            <Link prefetch={false} href={songPath(t)} className="hover:underline">{t.title}</Link>
          </h3>
          <Link href={`/artist/${slugify(t.artist)}`} className="mt-0.5 block break-words text-sm text-[color:var(--muted)] hover:text-white hover:underline">
            {t.artist}
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[13px] tabular-nums text-[color:var(--muted)]">{t.plays}</span>
            <SongActions t={t} />
          </div>
        </div>
      </div>
    </article>
  );
}

function TrendingInner() {
  const params = useSearchParams();
  const { tracks, artists, playTrack } = useLibrary();
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState("All");
  const [sort, setSort] = useState<SortKey>("trending");
  const [page, setPage] = useState(1);
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(params.get("q") || "");
    const m = params.get("mood");
    // A fresh search must not stay hidden behind an old mood filter.
    setMood(m && MOODS.includes(m) ? m : "All");
  }, [params]);

  // Any filter change starts back at page 1.
  useEffect(() => setPage(1), [query, mood, sort]);

  const visible = useMemo(() => {
    const filtered = tracks.filter(
      (t) => matchesSearch(query, t.title, t.artist, t.album) && (mood === "All" || t.mood === mood)
    );
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "name": return a.title.localeCompare(b.title);
        case "artist": return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
        case "newest": return (b.addedAt || 0) - (a.addedAt || 0);
        case "duration-asc": return (a.durationSec || 0) - (b.durationSec || 0);
        case "duration-desc": return (b.durationSec || 0) - (a.durationSec || 0);
        default: return 0;
      }
    });
  }, [tracks, query, mood, sort]);

  const isChart = !query.trim() && mood === "All" && sort === "trending";
  const featured = isChart ? visible.slice(0, 3) : [];
  const trendingRest = isChart ? visible.slice(3, 10) : [];
  const chart = visible;
  const rankOffset = 0;
  const totalPages = Math.max(1, Math.ceil(chart.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageRows = chart.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const goPage = (p: number) => {
    setPage(p);
    chartRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="pt-2 sm:pt-4">
      {/* Masthead */}
      <header data-fade className="border-b-2 border-white/80 pb-5">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: "var(--accent2)" }}>
          <TrendingUp className="h-4 w-4" /> Trending first, then every song
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <h1 className="font-display text-5xl font-semibold tracking-tight text-white sm:text-6xl">All Songs</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[color:var(--muted)]">
              What is trending on Wavvy right now, then the full library —
              Bangla bands, Coke Studio favourites, Hindi and Pakistani chart
              songs, and global hits.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="font-display text-3xl font-semibold leading-none text-white">{tracks.length}</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--muted)]">Songs</p>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl font-semibold leading-none text-white">{artists.length}</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--muted)]">Artists</p>
            </div>
            <button
              onClick={() => visible.length && playTrack(visible, 0)}
              className="btn-press flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
              style={{ background: "var(--accent)" }}
            >
              <Play className="h-4 w-4 fill-current" /> Play trending
            </button>
          </div>
        </div>
      </header>

      {/* Trending: top 3 featured + ranks 4-10 */}
      {featured.length > 0 && (
        <>
        <div data-fade className="mt-7 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-3xl font-semibold text-white">Trending</h2>
          <p className="text-sm text-[#a8bed8]">Top 10 this week</p>
        </div>
        <div data-reveal className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <FeaturedCard t={featured[0]} rank={1} list={visible} big />
          <div className="grid gap-3 sm:col-span-1 lg:col-span-2 lg:grid-cols-2">
            {featured.slice(1).map((t, i) => (
              <FeaturedCard key={t.id} t={t} rank={i + 2} list={visible} />
            ))}
          </div>
        </div>
        <div data-reveal className="mt-3">
          {trendingRest.map((t, i) => (
            <TrackRow key={t.id} t={t} i={i + 3} list={visible} />
          ))}
        </div>
        </>
      )}

      {/* All Songs toolbar: mood chips + search + sort */}
      <div data-fade className="mt-10 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl font-semibold text-white">All Songs</h2>
        <p className="text-sm tabular-nums text-[color:var(--muted)]">{visible.length} songs · 20 per page</p>
      </div>
      <div data-fade className="mt-3 border-y border-[color:var(--border)] py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Filter by mood">
            {MOODS.map((m) => (
              <button
                key={m}
                onClick={() => setMood(m)}
                aria-pressed={mood === m}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  mood === m ? "bg-white text-black" : "border border-[color:var(--border-strong)] text-white hover:border-[color:var(--accent2)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-[420px] sm:ml-auto">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[color:var(--muted)]" />
              <input
                type="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search songs or artists"
                aria-label="Search songs or artists"
                className="w-full rounded-full border border-transparent bg-[var(--surface-hover)] py-2.5 pl-11 pr-4 text-sm text-white placeholder:text-[color:var(--muted)] hover:border-[color:var(--border-strong)] focus:border-[color:var(--accent2)] focus:outline-none"
              />
            </div>
            <SortSelect value={sort} onChange={setSort} options={SORTS} label="Sort songs" />
          </div>
        </div>
      </div>

      {/* Ranked chart */}
      <div ref={chartRef} data-reveal className="scroll-mt-24 pt-4 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1 pb-2">
          <h2 className="font-display text-2xl font-semibold text-white">
            {query.trim() ? `Results for “${query.trim()}”` : mood !== "All" ? `${mood} songs` : "Every song on Wavvy"}
          </h2>
          <p className="text-sm tabular-nums text-[color:var(--muted)]">
            {chart.length} song{chart.length === 1 ? "" : "s"}
            {totalPages > 1 ? ` · Page ${safePage} of ${totalPages}` : ""}
          </p>
        </div>
        <TrackTableHead />
        <div className="pt-1">
          {pageRows.length ? (
            pageRows.map((t, i) => (
              <TrackRow key={t.id} t={t} i={rankOffset + (safePage - 1) * PER_PAGE + i} list={visible} />
            ))
          ) : (
            <div className="px-4 py-10 text-sm text-[color:var(--muted)]">
              <p>No results found{query.trim() ? ` for “${query.trim()}”` : ""}.</p>
              {query.trim() && (
                <Link
                  prefetch={false}
                  href={`/agent?q=${encodeURIComponent(query.trim())}`}
                  className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-white"
                  style={{ background: "var(--accent)" }}
                >
                  Ask AI to find “{query.trim()}”
                </Link>
              )}
            </div>
          )}
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPage={goPage} label="All songs pages" />
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <section className="pt-2 sm:pt-4">
            <h1 className="font-display text-5xl font-semibold tracking-tight text-white sm:text-6xl">
              All Songs
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--muted)]">
              The most played tracks on Wavvy this week — Bangla band hits from
              Warfaze, Nemesis and Artcell, Coke Studio Bangla favourites, Hindi
              and Pakistani chart songs, and global trending tracks. Search by
              song or artist, filter by mood, and play free with synced lyrics.
            </p>
          </section>
        }
      >
        <TrendingInner />
      </Suspense>
    </AppShell>
  );
}
