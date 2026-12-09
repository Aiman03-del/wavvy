"use client";

/** Lyrics page: synced highlight for the current song.
 *  Logged-out visitors see a preview; full lyrics need an account. */
import AppShell from "@/components/AppShell";
import LyricsPanel from "@/components/LyricsPanel";

export default function Page() {
  return (
    <AppShell>
      <section className="pt-2 sm:pt-4">
        <h1 data-fade className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Lyrics
        </h1>
        <p data-fade className="mt-1 text-sm text-[color:var(--muted)]">
          Lines highlight as they are sung. Tap any line to jump to that part. Play any song on Wavvy and follow along here — logged-out visitors see a preview, and a free account unlocks full lyrics.
        </p>
        <div data-reveal className="mt-6 pb-10">
          <LyricsPanel />
        </div>
      </section>
    </AppShell>
  );
}
