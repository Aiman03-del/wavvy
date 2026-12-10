"use client";

/** Home: editorial hero with featured track, pill quick-picks,
 *  plain bordered cards and solid mood collections. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, Pause, Play, Sparkles } from "lucide-react";
import { playlists } from "@/lib/tracks";
import { slugify } from "@/lib/artists";
import Cover from "@/components/Cover";
import ArtistPhoto from "@/components/ArtistPhoto";
import TrackRow, { SongActions } from "@/components/TrackRow";
import { forYouPlaylist } from "@/lib/recommend";
import AppShell from "@/components/AppShell";
import { useLibrary } from "@/components/Library";
import { usePlayer } from "@/components/PlayerProvider";
import { songPath } from "@/lib/seo";

const PLAYLIST_DESC: Record<string, string> = {
  Chill: "Slow songs for late drives and quiet rooms.",
  Happy: "Bright tracks to start the day right.",
  Sad: "For rainy evenings and unsent letters.",
  Party: "High-energy picks that keep the floor moving.",
  Focus: "Steady, wordless-leaning music for deep work.",
};

function SectionHead({ title, href, kicker }: { title: string; href?: string; kicker: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.28em]" style={{ color: "var(--accent2)" }}>
          {kicker}
        </p>
        <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1 rounded-full border border-[color:var(--border)] px-3.5 py-1.5 text-[13px] font-semibold text-[color:var(--muted)] hover:border-[color:var(--accent2)] hover:text-white"
        >
          Show all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const player = usePlayer();
  const { tracks, track, playTrack, toggle, artists, follows, toggleFollow, user, history } = useLibrary();
  const forYou = forYouPlaylist(tracks, history, 8);
  const madeForYou = forYou.picks;
  const [greeting, setGreeting] = useState("Good evening");
  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  }, []);

  const featured = tracks[0];
  const featuredCurrent = featured && featured.id === track.id && Boolean(player.current);

  return (
    <AppShell>
      {/* ---------- Editorial hero ---------- */}
      <section className="pt-8 sm:pt-12">
        <div className="grid items-start gap-10 border-b border-[color:var(--border)] pb-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div data-fade className="min-w-0">
            <p
              className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-[color:var(--muted)]"
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent2)" }} />
              {greeting} — welcome to Wavvy
            </p>
            <h1 className="font-display mt-6 text-[44px] font-semibold leading-[1.02] tracking-tight text-white sm:text-[64px] lg:text-[72px]">
              Ride the
              <span className="block italic" style={{ color: "var(--accent2)" }}>
                wave of sound.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[color:var(--muted)] sm:text-base">
              Trending tracks, mood collections and lyrics that light up as they
              are sung. Free, no ads — just press play and drift.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {featured && (
                <button
                  onClick={() =>
                    featuredCurrent ? toggle() : playTrack(tracks, tracks.indexOf(featured))
                  }
                  className="btn-press flex items-center gap-2.5 rounded-md py-3 pl-4 pr-6 text-[15px] font-bold text-white"
                  style={{ background: "var(--accent)" }}
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20">
                    {featuredCurrent && player.playing ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    )}
                  </span>
                  {featuredCurrent && player.playing ? "Pause the featured track" : "Play the featured track"}
                </button>
              )}
              <Link
                href="/trending"
                className="btn-press flex items-center gap-2 rounded-md border border-[color:var(--border-strong)] px-6 py-3.5 text-[15px] font-semibold text-white hover:border-[color:var(--accent2)]"
              >
                Explore trending <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.22em] text-[color:var(--muted-2)]">
              {tracks.length} tracks · mood collections · synced lyrics
            </p>
          </div>

          {featured && (
            <div data-fade className="w-full max-w-[520px] lg:mt-14 lg:justify-self-end">
              <div className="group block w-full border border-[color:var(--border)] bg-[var(--surface-2)] p-3 text-left">
                <Link prefetch={false} href={songPath(featured)} aria-label={`Open ${featured.title} by ${featured.artist}`} className="block">
                  <Cover
                    track={featured}
                    className="aspect-video w-full rounded-none"
                    letterClass="hidden"
                  />
                </Link>
                <span className="flex items-start gap-4 px-1 pb-1 pt-4">
                  <span className="min-w-0 flex-1">
                    <span
                      className="text-[11px] font-bold uppercase tracking-[0.28em]"
                      style={{ color: "var(--accent2)" }}
                    >
                      Featured today
                    </span>
                    <Link prefetch={false} href={songPath(featured)} className="font-display mt-1 block text-[24px] font-semibold leading-tight text-white hover:underline">
                      {featured.title}
                    </Link>
                    <span className="mt-0.5 block truncate text-sm text-[color:var(--muted)]">
                      {featured.artist} · {featured.album}
                    </span>
                  </span>
                  <button
                    onClick={() => (featuredCurrent ? toggle() : playTrack(tracks, tracks.indexOf(featured)))}
                    aria-label={`${featuredCurrent && player.playing ? "Pause" : "Play"} ${featured.title} by ${featured.artist}`}
                    title={featuredCurrent && player.playing ? "Pause" : "Play"}
                    className="btn-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    {featuredCurrent && player.playing ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    )}
                  </button>
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ---------- Quick picks as pills ---------- */}
      <section className="pt-4">
        <div data-reveal>
          <SectionHead kicker="Jump straight in" title="On the crest" href="/trending" />
        </div>
        <div data-reveal className="mt-6 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {tracks.slice(0, 6).map((t, i) => {
            const isCurrent = t.id === track.id && Boolean(player.current);
            return (
              <div
                key={t.id}
                className={`group flex min-w-0 items-center gap-2 rounded-md border py-2 pl-2 pr-2 transition-colors ${
                  isCurrent
                    ? "border-[color:var(--accent)]/60 bg-[var(--surface)]"
                    : "border-[color:var(--border)] bg-[var(--surface)] hover:bg-[var(--surface)]"
                }`}
              >
                <Link prefetch={false} href={songPath(t)} aria-label={`Open ${t.title} by ${t.artist}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <Cover track={t} className="aspect-video h-11 shrink-0 rounded-sm" letterClass="hidden" />
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-normal break-words text-sm font-semibold leading-snug text-white hover:underline">{t.title}</span>
                    <span className="block whitespace-normal break-words text-xs leading-snug text-[color:var(--muted)]">{t.artist}</span>
                  </span>
                  <span className="font-display shrink-0 text-lg text-[color:var(--muted-2)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </Link>
                <button
                  onClick={() => (isCurrent ? toggle() : playTrack(tracks, tracks.indexOf(t)))}
                  aria-label={`${isCurrent && player.playing ? "Pause" : "Play"} ${t.title} by ${t.artist}`}
                  title={isCurrent && player.playing ? "Pause" : "Play"}
                  className="btn-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
                  style={{ background: "var(--accent)" }}
                >
                  {isCurrent && player.playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                </button>
                <SongActions t={t} />
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Arch cards ---------- */}
      <section className="pt-14">
        <div data-reveal>
          <SectionHead kicker="Fresh off the tide" title="Recently played" href="/trending" />
        </div>
        <div
          data-reveal
          className="no-scrollbar -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
        >
          {tracks.map((t) => (
            <div
              key={t.id}
              className="group w-[220px] shrink-0 border border-[color:var(--border)] bg-[var(--surface-2)] p-2.5 sm:w-[248px]"
            >
              <span className="relative block">
                <Link prefetch={false} href={songPath(t)} aria-label={`Open ${t.title} by ${t.artist}`} className="block">
                  <Cover
                    track={t}
                    className="aspect-video w-full rounded-none"
                    letterClass="text-[15px]"
                  />
                </Link>
                <button
                  onClick={() => (t.id === track.id && player.current ? toggle() : playTrack(tracks, tracks.indexOf(t)))}
                  aria-label={`${t.id === track.id && player.playing ? "Pause" : "Play"} ${t.title} by ${t.artist}`}
                  title={t.id === track.id && player.playing ? "Pause" : "Play"}
                  className="btn-press absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full text-white shadow-lg"
                  style={{ background: "var(--accent)" }}
                >
                  {t.id === track.id && player.playing ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  )}
                </button>
              </span>
              <Link prefetch={false} href={songPath(t)} className="mt-3 block whitespace-normal break-words px-1 text-[15px] font-semibold leading-snug text-white hover:underline">{t.title}</Link>
              <span className="mt-0.5 line-clamp-2 block px-1 text-[13px] leading-snug text-[color:var(--muted)]">
                {t.artist} · {t.album}
              </span>
              <div className="mt-1 flex justify-end px-1">
                <SongActions t={t} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Made for you (personalized) ---------- */}
      {madeForYou.length > 0 && (
        <section className="pt-14">
          <div data-reveal>
            <SectionHead
              kicker={forYou.seeds.length ? `From your last ${forYou.seeds.length} songs` : "Start listening, it learns your taste"}
              title="For You"
              href="/for-you"
            />
          </div>
          {madeForYou.length > 0 && (
            <button
              onClick={() => playTrack(madeForYou.map((r) => r.track), 0)}
              className="btn-press mt-5 flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold text-white"
              style={{ background: "var(--accent)" }}
            >
              <Play className="h-4 w-4 fill-current" /> Play For You
            </button>
          )}
          <div data-reveal className="mt-4">
            {madeForYou.map(({ track: t, reason }, i) => (
              <div key={t.id}>
                <TrackRow t={t} i={i} list={madeForYou.map((r) => r.track)} />
                <p className="-mt-1 px-4 pb-1 text-xs text-[color:var(--muted-2)]">{reason}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Artists ---------- */}
      <section className="pt-14">
        <div data-reveal>
          <SectionHead kicker="The people behind the songs" title="Artists" href="/artists" />
        </div>
        <div data-reveal className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {artists.slice(0, 10).map((a) => {
            const slug = slugify(a.name);
            const following = follows.has(slug);
            return (
              <div
                key={a.name}
                className="rounded-md border border-[color:var(--border)] bg-[var(--surface-2)] p-3 transition-colors hover:bg-[var(--surface)]"
              >
                <Link href={`/artist/${slug}`} className="block">
<ArtistPhoto name={a.name} photo={a.photo} className="w-full" />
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
                  className={`mt-3 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                    following
                      ? "bg-white text-[color:var(--bg)]"
                      : "border border-[color:var(--border-strong)] text-white hover:border-[color:var(--accent2)]"
                  }`}
                >
                  {following ? "Following" : user ? "Follow" : "Log in to follow"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Mood collections ---------- */}
      <section className="pt-14">
        <div data-reveal>
          <SectionHead kicker="Mood collections" title="Made for your moment" href="/library" />
        </div>
        <div
          data-reveal
          className="no-scrollbar -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
        >
          {playlists.map((p) => (
            <button
              key={p.name}
              onClick={() => {
                const first = tracks.find((t) => t.mood === p.mood);
                if (first) playTrack(tracks, tracks.indexOf(first));
                router.push(`/trending?mood=${p.mood}`);
              }}
              className="group w-[220px] shrink-0 text-left sm:w-[248px]"
            >
              <span
                className="relative block aspect-[4/3] w-full overflow-hidden rounded-md border border-[color:var(--border)]"
                style={{ background: p.gradient }}
              >
                <span className="absolute left-5 right-5 top-5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-white/75">
                    {p.mood} · {p.count} songs
                  </span>
                  <span className="font-display mt-1 block text-[26px] font-semibold leading-tight text-white">
                    {p.name}
                  </span>
                </span>
                <span
                  className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white text-[color:var(--bg)] opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                </span>
              </span>
              <span className="mt-3.5 line-clamp-2 block px-1 text-[13px] leading-snug text-[color:var(--muted)]">
                {PLAYLIST_DESC[p.mood]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ---------- Powered by ---------- */}
      <section data-reveal className="mt-16 border-t border-[color:var(--border)] pt-8">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.28em] text-[color:var(--muted-2)]">
          Powered by
        </p>
        <div
          className="logo-marquee relative mt-6 overflow-hidden"
        >
          <div className="logo-marquee-track flex w-max items-center gap-14 pr-14">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center gap-14" aria-hidden={copy === 1}>
                {[
                  { name: "Next.js", slug: "nextdotjs" },
                  { name: "React", slug: "react" },
                  { name: "TypeScript", slug: "typescript" },
                  { name: "Tailwind CSS", slug: "tailwindcss" },
                  { name: "GSAP", slug: "greensock" },
                  { name: "Vercel", slug: "vercel" },
                  { name: "YouTube", slug: "youtube" },
                  { name: "Lucide", slug: "lucide" },
                ].map((tech) => (
                  <span key={tech.slug} className="flex shrink-0 items-center gap-2.5 opacity-45 transition-opacity hover:opacity-90">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://cdn.simpleicons.org/${tech.slug}/white`} alt="" width={24} height={24} className="h-6 w-6" loading="lazy" decoding="async" />
                    <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-white">{tech.name}</span>
                  </span>
                ))}
                <span className="flex shrink-0 items-center gap-2.5 opacity-45 transition-opacity hover:opacity-90">
                  <span className="grid h-6 w-6 place-items-center rounded-[5px] bg-white text-[11px] font-extrabold tracking-tighter text-black">ik</span>
                  <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-white">ImageKit</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-14 border-t border-[color:var(--border)] pb-10 pt-10">
        <div className="flex flex-wrap items-start justify-between gap-8">
          <div className="max-w-xs">
            <p className="font-display text-3xl font-semibold text-white">Wavvy</p>
            <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">
              Music that moves with you — free streaming, mood collections and
              lyrics that light up as they are sung.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-12 gap-y-6">
            {[
              { h: "Listen", links: [["Trending", "/trending"], ["Artists", "/artists"], ["For You", "/for-you"]] },
              { h: "Yours", links: [["Your Library", "/library"], ["Profile", "/profile"], ["Settings", "/settings"]] },
              { h: "Discover", links: [["Ask Wavvy AI", "/agent"], ["Home", "/"], ["Log in", "/login"]] },
            ].map((col) => (
              <div key={col.h}>
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[color:var(--muted-2)]">{col.h}</p>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map(([l, href]) => (
                    <li key={l}>
                      <Link href={href} className="text-sm text-[color:var(--muted)] hover:text-white hover:underline">{l}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--border)] pt-6 text-[13px] text-[color:var(--muted-2)]">
          <p>Legal · Privacy · Cookies</p>
          <p>© {new Date().getFullYear()} Wavvy</p>
        </div>
      </footer>
    </AppShell>
  );
}
