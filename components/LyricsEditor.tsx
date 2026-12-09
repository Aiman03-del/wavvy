"use client";

import type { Track } from "@/lib/tracks";

/**
 * Lyrics editing is locked for users for now (owner decision) —
 * admin only, from the admin panel. Auto lyrics display
 * (LRCLIB) is unaffected. This renders nothing.
 */
export default function LyricsEditor({ track }: { track: Track }) {
  void track;
  return null;
}
