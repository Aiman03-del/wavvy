"use client";

/** Artists: all artist profiles grid. Follow requires login. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Play, Search } from "lucide-react";
import SortSelect from "@/components/SortSelect";
import Pagination from "@/components/Pagination";
import { matchesSearch } from "@/lib/search";
import { slugify } from "@/lib/artists";
import AppShell from "@/components/AppShell";
import ArtistPhoto from "@/components/ArtistPhoto";
import { useLibrary } from "@/components/Library";

type SortKey = "name" | "name-desc" | "songs-desc" | "songs-asc";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "songs-desc", label: "Most songs" },
  { value: "songs-asc", label: "Fewest songs" },
];

export default function Page() {
  const { artists, follows, toggleFollow, user } = useLibrary();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("name");
  const [page, setPage] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => setPage(1), [query, sort]);
  const visible = artists
    .filter((a) => matchesSearch(query, a.name))
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name)
      : sort === "name-desc" ? b.name.localeCompare(a.name)
      : sort === "songs-desc" ? b.count - a.count || a.name.localeCompare(b.name)
      : a.count - b.count || a.name.localeCompare(b.name)
    );
  const PER_PAGE = 20;
  const totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageArtists = visible.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const goPage = (p: number) => { setPage(p); gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <AppShell>
      <section className="pt-2 sm:pt-4">
        <h1 data-fade className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Artists
        </h1>
        <p data-fade className="mt-1 text-sm text-[color:var(--muted)]">
          Every singer on Wavvy gets a profile automatically — from Bangla bands like Warfaze, Nemesis, Artcell and Aurthohin to Coke Studio Bangla, Arijit Singh and global stars. Open a profile to play their songs, or follow them to keep them in your library.
        </p>
        <div data-fade className="mt-5 flex max-w-[640px] items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[color:var(--muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search artists"
              className="w-full rounded-full border border-transparent bg-[var(--surface-hover)] py-2.5 pl-11 pr-4 text-sm text-white placeholder:text-[color:var(--muted)] hover:border-[color:var(--border-strong)] focus:border-[color:var(--accent2)] focus:outline-none" />
          </div>
          <SortSelect value={sort} onChange={setSort} options={SORTS} label="Sort artists" />
        </div>
        <div ref={gridRef} data-reveal className="mt-6 grid scroll-mt-24 grid-cols-2 gap-2 pb-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {pageArtists.map((a) => {
            const slug = slugify(a.name);
            const following = follows.has(slug);
            return (
              <div key={a.name} className="group rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] p-3 transition-colors hover:bg-[var(--surface)]">
                <Link href={`/artist/${slug}`} className="block">
                  <span className="relative block">
<ArtistPhoto name={a.name} photo={a.photo} className="w-full" />
                    <span
                      className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full text-white opacity-0 transition-opacity group-hover:opacity-100"
                      style={{ background: "var(--accent)" }}
                    >
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </span>
                  <span className="mt-3 flex min-w-0 items-center gap-1.5 text-[15px] font-semibold text-white">
                    <span className="truncate">{a.name}</span>
                    <BadgeCheck className="h-4 w-4 shrink-0" style={{ color: "var(--accent2)" }} />
                  </span>
                  <span className="mt-1 block text-[13px] text-[color:var(--muted)]">
                    Artist · {a.count} {a.count === 1 ? "song" : "songs"}
                  </span>
                </Link>
                <button
                  onClick={() => toggleFollow(slug)}
                  className={`mt-3 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    following
                      ? "bg-white text-black"
                      : "border border-[color:var(--border-strong)] text-white hover:border-[color:var(--accent2)]"
                  }`}
                >
                  {following ? "Following" : user ? "Follow" : "Log in to follow"}
                </button>
              </div>
            );
          })}
        </div>
        {!visible.length && <p className="pb-10 text-sm text-[color:var(--muted)]">No artists found for &ldquo;{query}&rdquo;.</p>}
        {visible.length > 0 && (
          <p className="pt-2 text-center text-sm tabular-nums text-[color:var(--muted)]">
            {visible.length} artists{totalPages > 1 ? ` · Page ${safePage} of ${totalPages}` : ""}
          </p>
        )}
        <Pagination page={safePage} totalPages={totalPages} onPage={goPage} label="Artist pages" />
      </section>
    </AppShell>
  );
}
