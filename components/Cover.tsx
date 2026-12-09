import type { Track } from "@/lib/tracks";
import { smallThumb } from "@/lib/thumb";

/**
 * Album artwork. Uploaded cover image if present; otherwise a muted,
 * print-like sleeve: flat colour field, artist name set small at the top,
 * title at the bottom — the way real cover art is typeset.
 */
export default function Cover({
  track,
  className = "",
  letterClass = "text-sm",
}: {
  track: Track;
  className?: string;
  letterClass?: string;
}) {
  // Stored covers may carry an old gradient string — flatten to its
  // first solid colour so sleeves stay plain.
  const solid = track.gradient?.match(/#[0-9a-fA-F]{6}/)?.[0] ?? "var(--surface-3)";
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-md bg-[var(--surface-2)] ${className}`}
      aria-hidden
    >
      {track.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={smallThumb(track.cover)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        <>
          <div
            className="absolute inset-0"
            style={{ background: solid }}
          />
          {letterClass !== "hidden" && (
            <>
              <span className="absolute left-2 top-1.5 right-2 truncate text-[8px] font-semibold uppercase tracking-[0.14em] text-white/75">
                {track.artist}
              </span>
              <span
                className={`absolute bottom-1.5 left-2 right-2 font-bold leading-tight tracking-tight text-white ${letterClass}`}
              >
                {track.title}
              </span>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function EqBars({ className = "h-4" }: { className?: string }) {
  return (
    <span className={`flex items-end gap-[2px] ${className}`} aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="eq-bar w-[3px]"
          style={{
            height: "100%",
            background: "var(--accent2)",
            animationDelay: `${i * 0.16}s`,
            animationDuration: `${0.8 + i * 0.13}s`,
          }}
        />
      ))}
    </span>
  );
}
