"use client";

/**
 * Animated Wavvy logo loading screen.
 * - Splash: shown on first/full load for ~1s, then fades out smoothly.
 * - app/loading.tsx reuses <LoadingLogo> for route transitions.
 * Colours come from the theme accent variables.
 */
import { useEffect, useState } from "react";

export function LoadingLogo({ className = "h-16 w-[124px]" }: { className?: string }) {
  const wave =
    "M5 12 C9 5.5, 15 6.5, 19.5 14.5 C22.5 20, 26 19.5, 30 11.5 C34 3.5, 40.5 3.5, 44.5 12.5 C47.5 19, 51 19, 55 11.5 C57.5 7, 60.5 6, 62 8";
  return (
    <svg
      viewBox="0 0 66 34"
      className={`loading-logo shrink-0 overflow-visible ${className}`}
      role="img"
      aria-label="Wavvy loading"
    >
      <g style={{ transformOrigin: "33px 17px" }}>
        <path
          className="loading-wave-under"
          d={wave}
          pathLength={100}
          fill="none"
          strokeWidth="7.5"
          strokeLinecap="round"
          transform="translate(0 4.5)"
          style={{ stroke: "var(--accent)", opacity: 0.45 }}
        />
        <path
          className="loading-wave-main"
          d={wave}
          pathLength={100}
          fill="none"
          style={{ stroke: "var(--accent2)" }}
          strokeWidth="7.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/** Full-page loading state: animated logo only, no "Loading…" text. */
export function PageLoading({ className = "min-h-screen" }: { className?: string }) {
  return (
    <div role="status" aria-label="Loading" aria-busy="true" className={`grid place-items-center ${className}`}>
      <LoadingLogo />
    </div>
  );
}

export default function LoadingScreen() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fadeAt = reduced ? 100 : 500;
    const goneAt = reduced ? 250 : 850;
    const t1 = setTimeout(() => setPhase("fade"), fadeAt);
    const t2 = setTimeout(() => setPhase("gone"), goneAt);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div
      aria-hidden="true"
      className={`splash-screen fixed inset-0 z-[100] grid place-items-center bg-[var(--bg)] transition-opacity duration-400 ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <LoadingLogo />
    </div>
  );
}
