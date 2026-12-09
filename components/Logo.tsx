/**
 * Wavvy logo — inline SVG recreation of the original wave mark:
 * a smooth, thick ribbon "W" (rounded peaks, deep valleys) with a darker
 * underside ribbon. Colours come from the theme accent variables, so
 * switching theme recolours the logo instantly. Mark only, no wordmark.
 */
export function LogoMark({ className = "h-9 w-[54px]" }: { className?: string }) {
  const wave =
    "M5 12 C9 5.5, 15 6.5, 19.5 14.5 C22.5 20, 26 19.5, 30 11.5 C34 3.5, 40.5 3.5, 44.5 12.5 C47.5 19, 51 19, 55 11.5 C57.5 7, 60.5 6, 62 8";
  return (
    <svg
      data-logo-slot
      viewBox="0 0 66 34"
      className={`shrink-0 overflow-visible ${className}`}
      role="img"
      aria-label="Wavvy"
    >
      <g className="logo-wave-group" style={{ transformOrigin: "33px 17px" }}>
        {/* darker underside ribbon */}
        <path
          d={wave}
          fill="none"
          strokeWidth="7.5"
          strokeLinecap="round"
          transform="translate(0 4.5)"
          style={{ stroke: "var(--accent)", opacity: 0.45 }}
        />
        {/* main ribbon */}
        <path
          d={wave}
          fill="none"
          style={{ stroke: "var(--accent2)" }}
          strokeWidth="7.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export default function Logo({
  markClass = "h-9 w-[54px]",
}: {
  markClass?: string;
  textClass?: string;
}) {
  return <LogoMark className={markClass} />;
}
