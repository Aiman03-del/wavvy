"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, PencilLine } from "lucide-react";
import type { Track } from "@/lib/tracks";
import { fmt, useLibrary } from "@/components/Library";

/**
 * Add / edit lyrics for a song (logged-in users). Plain lines work;
 * [mm:ss] at a line start makes it synced. Saved server-side with
 * credit; admin can edit or delete later from the admin panel.
 */
export default function LyricsEditor({ track }: { track: Track }) {
  const { user, applyLyrics, showNotice, showError } = useLibrary();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const hasLyrics = track.lyrics.length > 4;

  const start = () => {
    setText(
      track.lyrics
        .map((line, i) => (track.lyricTimes?.[i] != null ? `[${fmt(track.lyricTimes[i])}] ${line}` : line))
        .join("\n")
    );
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/lyrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: String(track.id), lyrics: text }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.lyrics) throw new Error(data?.error || "Could not save lyrics.");
      applyLyrics(String(track.id), data.lyrics, data.lyricTimes);
      showNotice("Lyrics saved — thank you!");
      setOpen(false);
    } catch (e) {
      showError(e instanceof Error ? e.message : "Could not save lyrics.");
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "/")}`}
        className="inline-flex items-center gap-2 rounded-full border border-[#2c4f73] px-4 py-2 text-sm font-semibold text-white hover:border-[#7fb6d4]"
      >
        <PencilLine className="h-4 w-4" /> Log in to {hasLyrics ? "edit" : "add"} lyrics
      </Link>
    );
  }
  if (!open) {
    return (
      <button
        onClick={start}
        className="inline-flex items-center gap-2 rounded-full border border-[#2c4f73] px-4 py-2 text-sm font-semibold text-white hover:border-[#7fb6d4]"
      >
        <PencilLine className="h-4 w-4" /> {hasLyrics ? "Edit lyrics" : "Add lyrics"}
      </button>
    );
  }
  return (
    <div className="w-full rounded-md border border-[#22405f] bg-[#0e2438] p-4 text-left">
      <p className="text-sm font-semibold text-white">{hasLyrics ? "Edit" : "Add"} lyrics — {track.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-[#a8bed8]">
        One line per row. Put <span className="text-white">[0:12]</span> at the start of a line to sync it with the song.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        placeholder={"[0:05] First line…\n[0:10] Second line…"}
        className="mt-3 w-full rounded-md border border-[#2c4f73] bg-[#0b1c30] p-3 text-sm leading-relaxed text-white placeholder:text-[#5f7a99] focus:border-[#7fb6d4] focus:outline-none"
      />
      <div className="mt-3 flex gap-2">
        <button
          onClick={save}
          disabled={busy || !text.trim()}
          className="flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
          style={{ background: "var(--accent)" }}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save lyrics
        </button>
        <button
          onClick={() => setOpen(false)}
          className="rounded-full border border-[#2c4f73] px-5 py-2 text-sm font-semibold text-white hover:border-[#7fb6d4]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
