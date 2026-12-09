import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Home, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import { LogoMark } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Page not found — Wavvy",
  description: "This page could not be found on Wavvy. Head back home or browse trending songs.",
  robots: { index: false, follow: true },
};

/** Custom 404 — same deep-navy editorial look as the rest of Wavvy. */
export default function NotFound() {
  return (
    <AppShell>
      <section className="flex flex-col items-center px-4 pb-24 pt-14 text-center sm:pt-20">
        <LogoMark className="h-14 w-[84px]" />
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--muted-2)]">
          Error 404
        </p>
        <h1 className="font-display mt-3 text-[44px] font-semibold leading-[1.02] tracking-tight text-white sm:text-[64px]">
          This track
          <br />
          <span className="italic" style={{ color: "var(--accent2)" }}>
            doesn&apos;t exist.
          </span>
        </h1>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-[color:var(--muted)] sm:text-base">
          The page you&apos;re looking for isn&apos;t here — it may have moved, or the
          link might be wrong. The music, though, is still playing.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="btn-press inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white"
            style={{ background: "var(--accent)" }}
          >
            <Home size={17} strokeWidth={2.4} />
            Back home
          </Link>
          <Link
            href="/trending"
            className="btn-press inline-flex items-center gap-2 rounded-full border border-white/15 bg-[var(--panel)] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Flame size={17} strokeWidth={2.4} />
            Trending songs
          </Link>
          <Link
            href="/agent"
            className="btn-press inline-flex items-center gap-2 rounded-full border border-white/15 bg-[var(--panel)] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Sparkles size={17} strokeWidth={2.4} />
            Ask Wavvy AI
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
