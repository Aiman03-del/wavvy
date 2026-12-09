"use client";

/** Ask Wavvy AI: search, pick a match, request auto-approval. */
import AppShell from "@/components/AppShell";
import Agent from "@/components/Agent";

export default function Page() {
  return (
    <AppShell>
      <section className="pt-2 sm:pt-4">
        <h1 data-fade className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Ask Wavvy AI
        </h1>
        <p data-fade className="mt-1 text-sm text-[color:var(--muted)]">
          Tell the agent a song and artist — it finds matches, you pick one, and real songs
          are added automatically. Bangla, Hindi, Pakistani, English or K-pop: if it is a
          real song, Wavvy AI checks it, finds the true artist, and puts it in Trending.
        </p>
        <div data-reveal className="mt-6 pb-10">
          <Agent />
        </div>
      </section>
    </AppShell>
  );
}
