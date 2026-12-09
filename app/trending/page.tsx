"use client";

/** Trending: full track table with search + mood filter. */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import TrackRow, { TrackTableHead } from "@/components/TrackRow";
import { useLibrary } from "@/components/Library";
import { matchesSearch } from "@/lib/search";
import Link from "next/link";
import SortSelect from "@/components/SortSelect";

const MOODS = ["All", "Chill", "Happy", "Sad", "Party", "Focus"];
type SortKey = "trending" | "name" | "artist" | "newest" | "duration-asc" | "duration-desc";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "trending", label: "Trending" },
  { value: "name", label: "Name A–Z" },
  { value: "artist", label: "Artist A–Z" },
  { value: "newest", label: "Newest first" },
  { value: "duration-asc", label: "Shortest first" },
  { value: "duration-desc", label: "Longest first" },
];

function TrendingInner() {
  const params = useSearchParams();
  const { tracks } = useLibrary();
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState("All");
  const [sort, setSort] = useState<SortKey>("trending");

  useEffect(() => {
    setQuery(params.get("q") || "");
    const m = params.get("mood");
    // A fresh search must not stay hidden behind an old mood filter.
    setMood(m && MOODS.includes(m) ? m : "All");
  }, [params]);

  const filtered = tracks.filter(
    (t) => matchesSearch(query, t.title, t.artist, t.album) && (mood === "All" || t.mood === mood)
  );
  const visible = [...filtered].sort((a, b) => {
    switch (sort) {
      case "name": return a.title.localeCompare(b.title);
      case "artist": return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
      case "newest": return (b.addedAt || 0) - (a.addedAt || 0);
      case "duration-asc": return (a.durationSec || 0) - (b.durationSec || 0);
      case "duration-desc": return (b.durationSec || 0) - (a.durationSec || 0);
      default: return 0;
    }
  });

  return (
    <section className="pt-2 sm:pt-4">
      <div data-fade className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">Trending now</h1>
          <p className="mt-1 text-sm text-[#a8bed8]">The most played tracks on Wavvy this week.</p>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0">
          {MOODS.map((m) => (
            <button
              key={m}
              onClick={() => setMood(m)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                mood === m ? "bg-white text-black" : "bg-[#10263f] text-white hover:bg-white/[0.14]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div data-fade className="mt-5 flex max-w-[640px] items-center gap-2">
        <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a8bed8]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs or artists"
          className="w-full rounded-full border border-transparent bg-[#122f52] py-2.5 pl-11 pr-4 text-sm text-white placeholder:text-[#a8bed8] hover:border-[#2c4f73] focus:border-[#7fb6d4] focus:outline-none"
        />
        </div>
        <SortSelect value={sort} onChange={setSort} options={SORTS} label="Sort songs" />
      </div>

      <div data-reveal className="mt-5 pb-10">
        {query.trim() && (
          <p className="px-1 pb-2 text-sm text-[#a8bed8]">{visible.length} result{visible.length === 1 ? "" : "s"} for &ldquo;{query.trim()}&rdquo;</p>
        )}
        <TrackTableHead />
        <div className="pt-2">
          {visible.length ? (
            visible.map((t, i) => <TrackRow key={t.id} t={t} i={i} list={visible} />)
          ) : (
            <div className="px-4 py-10 text-sm text-[#a8bed8]">
              <p>No results found for &ldquo;{query}&rdquo;.</p>
              <Link
                prefetch={false}
                href={`/agent?q=${encodeURIComponent(query.trim())}`}
                className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-white"
                style={{ background: "var(--accent)" }}
              >
                Ask AI to find &ldquo;{query.trim()}&rdquo;
              </Link>
            </div>
          )}
        </div>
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
            <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Trending now
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#a8bed8]">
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
