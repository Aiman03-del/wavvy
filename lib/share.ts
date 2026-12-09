import type { Track } from "@/lib/tracks";
import { songPath } from "@/lib/seo";

/** Deep link that opens Wavvy with this song loaded in the player. */
export function songShareUrl(track: Pick<Track, "id" | "title">): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://wavvyplay.vercel.app";
  return `${origin}${songPath(track)}`;
}

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/**
 * Share via the native share sheet (Web Share API) when available —
 * Messenger, WhatsApp, etc. on mobile — otherwise copy the link.
 */
export async function shareLink(data: {
  title: string;
  text: string;
  url: string;
}): Promise<ShareResult> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return "shared";
    } catch (e) {
      // User closed the share sheet — not an error, don't copy either.
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Any other share failure falls through to copy-link.
    }
  }
  try {
    await navigator.clipboard.writeText(data.url);
    return "copied";
  } catch {
    // Clipboard API needs a secure context / permission; last resort.
    try {
      const ta = document.createElement("textarea");
      ta.value = data.url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok ? "copied" : "failed";
    } catch {
      return "failed";
    }
  }
}

export function shareSong(track: Track): Promise<ShareResult> {
  return shareLink({
    title: `${track.title} — ${track.artist} | Wavvy`,
    text: `🎧 ${track.title} by ${track.artist} — listen on Wavvy`,
    url: songShareUrl(track),
  });
}
