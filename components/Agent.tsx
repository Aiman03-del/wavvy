"use client";

/**
 * Ask Wavvy AI — simple chatbot-style page.
 * Two fields (song + artist) and an Ask button. Suggestions appear
 * above as a plain list: clicking a song plays it in the main player,
 * the Add button adds it to the library (login required, auto-approved
 * only if it is really a song).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bot, Loader2, Pause, Play, Search, XCircle } from "lucide-react";
import type { SongRequest, VideoResult } from "@/lib/agent";
import type { Track } from "@/lib/tracks";
import { canonicalArtist } from "@/lib/artistName";
import { usePlayer } from "@/components/PlayerProvider";
import { useLibrary } from "@/components/Library";
import { EqBars } from "@/components/Cover";
import { smallThumb } from "@/lib/thumb";
import { LoadingLogo } from "@/components/LoadingScreen";
import { songDupKey, type ExistingSong } from "@/lib/duplicate";

type Msg = { id: number; text: string; kind: "agent" | "ok" | "error"; link?: string };

const fmtDur = (s?: number) => {
  if (!s) return "";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

export default function Agent() {
  const player = usePlayer();
  const { addRequestedTrack, tracks: libraryTracks, showNotice, showError } = useLibrary();
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 0,
      kind: "agent",
      text: "Hi! Tell me a song name and the artist — I'll show matching songs. Click one to play it, or press Add to put it in Wavvy.",
    },
  ]);
  const [results, setResults] = useState<VideoResult[]>([]);
  const [lastQuery, setLastQuery] = useState("");
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const msgId = useRef(1);
  const chatRef = useRef<HTMLDivElement>(null);

  const say = useCallback(
    (text: string, kind: Msg["kind"] = "agent", link?: string) => {
      setMessages((m) => [...m.slice(-11), { id: msgId.current++, text, kind, link }]);
    },
    []
  );

  // Songs already in Wavvy (by videoId or normalized title+artist):
  // their Add button shows "Added ✓" so a song is never added twice.
  const libraryVideoIds = useMemo(
    () => new Set(libraryTracks.map((t) => t.youtubeId).filter(Boolean)),
    [libraryTracks]
  );
  const libraryKeys = useMemo(
    () =>
      new Set(
        libraryTracks.map((t) => songDupKey(t.title, t.artist)).filter(Boolean)
      ),
    [libraryTracks]
  );
  const alreadyInLibrary = useCallback(
    (v: VideoResult) => {
      if (libraryVideoIds.has(v.videoId)) return true;
      const estArtist = canonicalArtist({
        channel: v.channel,
        title: v.title,
        query: `${song} ${artist}`,
      });
      const key = songDupKey(v.title, estArtist);
      return !!key && libraryKeys.has(key);
    },
    [libraryVideoIds, libraryKeys, song, artist]
  );

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const toTrack = (v: VideoResult): Track => ({
    id: `yt-${v.videoId}`,
    title: v.title,
    artist: canonicalArtist({ channel: v.channel, title: v.title, query: `${song} ${artist}` }),
    album: "Trending on Wavvy",
    mood: "Chill",
    plays: v.duration ? fmtDur(v.duration) : "",
    src: "",
    cover: v.thumbnail,
    gradient: "#17365f",
    glow: "transparent",
    lyrics: [],
    youtubeId: v.videoId,
    durationSec: v.duration,
  });

  /** Clicking a suggested song plays it directly in the main player. */
  const playSuggestion = (v: VideoResult) => {
    if (player.current?.youtubeId === v.videoId) {
      player.toggle();
      return;
    }
    player.playQueue(results.map(toTrack), results.indexOf(v));
  };

  const search = async (e?: React.FormEvent, preset?: string) => {
    e?.preventDefault();
    const songName = preset ?? song;
    const isLink = /youtu\.?be/.test(songName);
    const q = isLink ? songName.trim() : `${songName.trim()} ${artist.trim()}`.trim();
    if (!q) return;
    setBusy(true);
    setResults([]);
    setLastQuery(q);
    say(
      isLink
        ? "Reading that YouTube link…"
        : `Searching for “${songName.trim()}”${artist.trim() ? ` by ${artist.trim()}` : ""}…`
    );
    try {
      const res = await fetch("/api/agent/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = (await res.json()) as { results?: VideoResult[]; error?: string };
      if (!res.ok || !data.results?.length) {
        say(data.error || "No matching songs found. Try the exact song + artist name.", "error");
        showError("No matching songs found.");
        return;
      }
      setResults(data.results);
      say(
        data.results.length === 1
          ? "Found it! Click it to play, or press Add to put it in Wavvy."
          : `Found ${data.results.length} matching songs. কোনটা? Click one to play it, or press Add.`
      );
    } catch {
      say("Search failed. Check your connection, or paste a YouTube link instead.", "error");
    } finally {
      setBusy(false);
    }
  };

  const autoSearched = useRef(false);
  useEffect(() => {
    if (autoSearched.current) return;
    const q = new URLSearchParams(window.location.search).get("q")?.trim();
    if (!q) return;
    autoSearched.current = true;
    setSong(q);
    void search(undefined, q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Add button: request it, auto-approve if it's a song, add to library. */
  const add = async (v: VideoResult) => {
    const me = await fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .catch(() => ({}));
    if (!me.user) {
      say("Log in first to add this song to Wavvy. Taking you to the login page…", "error");
      setTimeout(() => {
        window.location.href = "/login?next=/agent";
      }, 900);
      return;
    }
    setAdding(v.videoId);
    say(`Checking “${v.title}”…`);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...v,
          query: lastQuery,
          source: /youtu\.?be/.test(lastQuery) ? "link" : "search",
        }),
      });
      const data = (await res.json()) as {
        request?: SongRequest;
        error?: string;
        loginRequired?: boolean;
        duplicate?: boolean;
        existing?: ExistingSong;
      };
      if (res.status === 401 || data.loginRequired) {
        say("Log in first to add this song to Wavvy. Taking you to the login page…", "error");
        setTimeout(() => {
          window.location.href = "/login?next=/agent";
        }, 900);
        return;
      }
      if (data.duplicate || res.status === 409) {
        setAdded((prev) => new Set(prev).add(v.videoId));
        showError("Already in Wavvy — this song can't be added twice.");
        say(
          data.existing
            ? `Already in Wavvy — “${data.existing.title}” by ${data.existing.artist} is already added, so it can't be added twice.`
            : "Already in Wavvy — this song can't be added twice.",
          "ok",
          data.existing?.path
        );
        return;
      }
      if (!res.ok || !data.request) {
        say(data.error || "Could not add that song. Please try again.", "error");
        showError(data.error || "Could not add that song. Please try again.");
        return;
      }
      if (data.request.status === "approved") {
        // Optimistic: song appears in Trending/home instantly.
        addRequestedTrack(data.request);
        setAdded((prev) => new Set(prev).add(v.videoId));
        say("Added to Wavvy — find it in Trending.", "ok");
        showNotice(`Added to Wavvy — ${data.request.title}`);
      } else {
        say(`Not added — ${data.request.reason} Pick a song instead.`, "error");
        showError("Not added — that does not look like a song.");
      }
    } catch {
      say("Could not reach the server. Please try again.", "error");
      showError("Could not reach the server. Please try again.");
    } finally {
      setAdding(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div
        ref={chatRef}
        className="no-scrollbar max-h-[240px] space-y-3 overflow-y-auto pr-1"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div key={m.id} className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--surface-3)]">
              <Bot className="h-4 w-4 text-[color:var(--muted)]" />
            </span>
            <p
              className={`max-w-[92%] rounded-2xl rounded-tl-md px-4 py-2.5 text-sm leading-relaxed ${
                m.kind === "ok"
                  ? "bg-emerald-500/10 text-emerald-200"
                  : m.kind === "error"
                    ? "bg-rose-500/10 text-rose-200"
                    : "bg-[var(--surface-2)] text-white"
              }`}
            >
              {m.text}
              {m.link && (
                <>
                  {" "}
                  <a href={m.link} className="font-semibold underline underline-offset-2">
                    Open song
                  </a>
                </>
              )}
            </p>
          </div>
        ))}
        {busy && (
          <div role="status" aria-label="Searching" aria-busy="true" className="flex pl-10 py-1">
            <LoadingLogo className="h-7 w-[54px]" />
          </div>
        )}
      </div>

      {results.length > 0 && (
        <ul className="mt-6 divide-y divide-white/[0.06]">
          {results.map((v) => {
            const isCurrent = player.current?.youtubeId === v.videoId;
            const isPlaying = isCurrent && player.playing;
            return (
              <li key={v.videoId} className="flex items-center gap-3 py-2.5">
                <button
                  onClick={() => playSuggestion(v)}
                  aria-label={isPlaying ? `Pause ${v.title}` : `Play ${v.title}`}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="relative shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={smallThumb(v.thumbnail)}
                      alt=""
                      loading="lazy"
                      className="aspect-video h-11 rounded-sm object-contain bg-[var(--bg)]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                    <span className="absolute inset-0 grid place-items-center rounded bg-black/35">
                      {isPlaying ? (
                        <Pause className="h-4 w-4 fill-white text-white" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                      )}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {v.title}
                    </span>
                    <span className="block truncate text-xs text-[color:var(--muted)]">
                      {canonicalArtist({ channel: v.channel, title: v.title, query: `${song} ${artist}` })}
                      {v.duration ? ` · ${fmtDur(v.duration)}` : ""}
                      {v.live ? " · LIVE" : ""}
                    </span>
                  </span>
                  {isPlaying && <EqBars className="h-3.5 shrink-0" />}
                </button>
                {(() => {
                  const inLibrary = added.has(v.videoId) || alreadyInLibrary(v);
                  return (
                    <button
                      onClick={() => add(v)}
                      disabled={adding !== null || inLibrary}
                      title={inLibrary ? "Already in Wavvy" : "Add to Wavvy"}
                      className="btn-press shrink-0 rounded-full px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      style={{ background: inLibrary ? "var(--surface-3)" : "var(--accent)" }}
                    >
                      {adding === v.videoId
                        ? "Checking…"
                        : inLibrary
                          ? "Added ✓"
                          : "Add"}
                    </button>
                  );
                })()}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={search} className="mt-6">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            value={song}
            onChange={(e) => setSong(e.target.value)}
            placeholder="Song name"
            aria-label="Song name"
            className="w-full rounded-lg border border-[color:var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-white placeholder:text-[color:var(--muted-2)] hover:border-[color:var(--border-strong)] focus:border-[color:var(--accent2)] focus:outline-none"
          />
          <input
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="Artist name"
            aria-label="Artist name"
            className="w-full rounded-lg border border-[color:var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-white placeholder:text-[color:var(--muted-2)] hover:border-[color:var(--border-strong)] focus:border-[color:var(--accent2)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !song.trim()}
          className="btn-press mt-2.5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white disabled:opacity-50"
          style={{ background: "var(--accent)" }}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {busy ? "Searching…" : "Ask"}
        </button>
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-[color:var(--muted-2)]">
          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Only songs are auto-approved. Podcasts, gameplay, news and long videos are rejected
          automatically. Songs added here play from YouTube, so they need internet and can&apos;t be
          downloaded for offline — only uploaded songs can.
        </p>
      </form>
    </div>
  );
}
