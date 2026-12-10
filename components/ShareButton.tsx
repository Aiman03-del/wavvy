"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import type { Track } from "@/lib/tracks";
import { shareLink, shareSong } from "@/lib/share";
import { useLibrary } from "@/components/Library";

/**
 * Share button: native share sheet on mobile, copy-link fallback
 * elsewhere (with a "Link copied" notice + check icon feedback).
 * Pass `track` for a song deep link, or title/text/url for a page
 * (artist / playlist). `pill` renders a labelled pill for headers.
 */
export default function ShareButton({
  track,
  title,
  text,
  url,
  pill = false,
  className = "",
  iconClassName = "h-[18px] w-[18px]",
}: {
  track?: Track;
  title?: string;
  text?: string;
  url?: string;
  pill?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  const { showNotice, showError } = useLibrary();
  const [copied, setCopied] = useState(false);
  const label = track ? `Share ${track.title}` : `Share ${title || "this page"}`;

  const onShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const result = track
      ? await shareSong(track)
      : await shareLink({
          title: title || "Wavvy",
          text: text || title || "Wavvy",
          url: url || window.location.href,
        });
    if (result === "copied") {
      setCopied(true);
      showNotice("Link copied — share it anywhere");
      setTimeout(() => setCopied(false), 2000);
    } else if (result === "failed") {
      showError("Could not copy the link");
    }
  };

  if (pill) {
    return (
      <button
        onClick={onShare}
        aria-label={label}
        className={`flex items-center gap-2 rounded-full border border-[color:var(--border-strong)] px-4 py-2 text-sm font-semibold text-white hover:border-[color:var(--accent2)] ${className}`}
      >
        {copied ? <Check className="h-4 w-4" style={{ color: "var(--accent2)" }} /> : <Share2 className="h-4 w-4" />}
        {copied ? "Copied" : "Share"}
      </button>
    );
  }
  return (
    <button
      onClick={onShare}
      aria-label={label}
      title="Share"
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-[color:var(--muted)] hover:text-white ${className}`}
    >
      {copied ? (
        <Check className={iconClassName} style={{ color: "var(--accent2)" }} />
      ) : (
        <Share2 className={iconClassName} />
      )}
    </button>
  );
}
