"use client";

/** For You: an auto-playlist built from the last 5 songs played.
 *  It rebuilds itself as listening changes — no saving needed. */
import Link from "next/link";
import { History, Play, Radio } from "lucide-react";
import AppShell from "@/components/AppShell";
import Cover from "@/components/Cover";
import TrackRow from "@/components/TrackRow";
import { useLibrary } from "@/components/Library";
import { forYouPlaylist } from "@/lib/recommend";
import { songPath } from "@/lib/seo";

export default function Page() {
  const { tracks, history, playTrack } = useLibrary();
  const { seeds, picks, topMoods, topArtists } = forYouPlaylist(tracks, history, 20);
  const list = picks.map((p) => p.track);

  return (
    <AppShell>
      <section className="pt-8 sm:pt-12">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em]" style={{ color: "var(--accent2)" }}>
          <Radio className="h-3.5 w-3.5" /> Auto-playlist · updates as you listen
        </p>
        <h1 className="font-display mt-3 text-[40px] font-semibold leading-[1.05] tracking-tight text-white sm:text-[56px]">
          For You
        </h1>
        <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[color:var(--muted)]">
          {seeds.length
            ? `Built from your last ${seeds.length} ${seeds.length === 1 ? "song" : "songs"}${
                topMoods.length ? ` — mostly ${topMoods.join(", ").toLowerCase()}` : ""
              }${topArtists.length ? `, with more from ${topArtists.slice(0, 2).join(" and ")}` : ""}. Play something different and this list changes with you.`
            : "Play a few songs and this page builds a playlist from your last 5 — same mood, same artists, ready to listen now. Until then, here is what is trending."}
        </p>

        {list.length > 0 && (
          <button
            onClick={() => playTrack(list, 0)}
            className="btn-press mt-7 flex items-center gap-2.5 rounded-md py-3 pl-4 pr-6 text-[15px] font-bold text-white"
            style={{ background: "var(--accent)" }}
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </span>
            Play For You
          </button>
        )}

        {seeds.length > 0 && (
          <div className="mt-10 border-t border-[color:var(--border)] pt-6">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-[color:var(--muted-2)]">
              <History className="h-3.5 w-3.5" /> Based on your last {seeds.length}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {seeds.map((s) => (
                <Link
                  prefetch={false}
                  key={s.id}
                  href={songPath(s)}
                  aria-label={`Open ${s.title} by ${s.artist}`}
                  className="flex max-w-full items-center gap-2.5 rounded-full border border-[color:var(--border)] bg-[var(--surface)] py-1 pl-1 pr-3.5 hover:border-[color:var(--accent2)]"
                >
                  <Cover track={s} className="aspect-video h-7 shrink-0 rounded-full" letterClass="hidden" />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold leading-tight text-white">{s.title}</span>
                    <span className="block truncate text-[11px] leading-tight text-[color:var(--muted)]">
                      {s.artist} · {s.mood}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8">
          {picks.map(({ track: t, reason }, i) => (
            <div key={t.id}>
              <TrackRow t={t} i={i} list={list} />
              <p className="-mt-1 px-4 pb-1 text-xs text-[color:var(--muted-2)]">{reason}</p>
            </div>
          ))}
          {!picks.length && (
            <p className="py-10 text-center text-sm text-[color:var(--muted)]">
              No songs yet — <Link href="/trending" className="font-semibold text-white underline">explore trending</Link> first.
            </p>
          )}
        </div>
      </section>
    </AppShell>
  );
}
