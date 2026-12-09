"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

/** Page numbers with ellipsis: 1 … 4 5 [6] 7 8 … 20 */
function pageList(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = new Set([1, 2, total - 1, total, page - 1, page, page + 1]);
  const nums = [...keep].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  nums.forEach((n, i) => {
    if (i && n - nums[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

export default function Pagination({
  page,
  totalPages,
  onPage,
  label = "Pages",
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
  label?: string;
}) {
  if (totalPages <= 1) return null;
  const btn =
    "grid h-9 min-w-9 place-items-center rounded-full border border-[color:var(--border-strong)] px-2 text-sm font-medium text-white transition-colors hover:border-[color:var(--accent2)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[color:var(--border-strong)]";
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center gap-1.5 py-6">
      <button className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pageList(page, totalPages).map((n, i) =>
        n === "…" ? (
          <span key={`e${i}`} className="px-1 text-sm text-[color:var(--muted)]" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={n}
            onClick={() => onPage(n)}
            aria-current={n === page ? "page" : undefined}
            aria-label={`Page ${n}`}
            className={
              n === page
                ? "grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm font-bold text-white"
                : btn
            }
            style={n === page ? { background: "var(--accent)" } : undefined}
          >
            {n}
          </button>
        )
      )}
      <button className={btn} disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
