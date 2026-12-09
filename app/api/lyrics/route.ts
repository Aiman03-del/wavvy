import { NextResponse } from "next/server";
import type { SongRequest } from "@/lib/agent";
import { parseLyrics } from "@/lib/db";
import { readJson, readTracks, writeJson, writeTracks } from "@/lib/server/store";
import { fetchLrclibLyrics } from "@/lib/server/lrclib";

export const dynamic = "force-dynamic";

const REQUESTS_PATH = "meta/requests.json";
const lineCount = (raw?: string) => (raw ? raw.split(/\r?\n/).filter((l) => l.trim()).length : 0);

/**
 * GET /api/lyrics?id=<track id>
 * Returns synced lyrics for a song, fetching from LRCLIB on first ask
 * and caching the result into the song's stored data, so every later
 * visit (and the admin panel) sees it without another lookup.
 * Falls back to whatever hook line is already stored.
 */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  // Requested (YouTube) songs: id is `yt-<videoId>`.
  if (id.startsWith("yt-")) {
    const videoId = id.slice(3);
    const all = await readJson<SongRequest[]>(REQUESTS_PATH, []).catch(() => []);
    const song = all.find((r) => r.videoId === videoId && r.status === "approved");
    if (!song) return NextResponse.json({ error: "Song not found" }, { status: 404 });
    if (lineCount(song.lyrics) > 4) {
      return NextResponse.json({ ...parseLyrics(song.lyrics || ""), source: "cache" });
    }
    const fetched = await fetchLrclibLyrics(song.title, song.artist || "", song.duration).catch(() => null);
    if (!fetched) {
      return NextResponse.json({ ...parseLyrics(song.lyrics || ""), source: "hook" });
    }
    // Cache into song data (re-read first so a stale list can't clobber
    // songs added while LRCLIB was answering).
    const fresh = await readJson<SongRequest[]>(REQUESTS_PATH, []).catch(() => all);
    const row = fresh.find((r) => r.videoId === videoId);
    if (row && lineCount(row.lyrics) <= 4) {
      row.lyrics = fetched.slice(0, 20000);
      await writeJson(REQUESTS_PATH, fresh).catch(() => {});
    }
    return NextResponse.json({ ...parseLyrics(fetched), source: "lrclib" });
  }

  // Admin-uploaded songs.
  const tracks = await readTracks().catch(() => []);
  const song = tracks.find((t) => String(t.id) === id);
  if (!song) return NextResponse.json({ error: "Song not found" }, { status: 404 });
  if ((song.lyrics?.length || 0) > 4) {
    return NextResponse.json({ lyrics: song.lyrics, lyricTimes: song.lyricTimes, source: "cache" });
  }
  const fetched = await fetchLrclibLyrics(song.title, song.artist).catch(() => null);
  if (!fetched) {
    return NextResponse.json({ lyrics: song.lyrics || [], lyricTimes: song.lyricTimes, source: "hook" });
  }
  const parsed = parseLyrics(fetched);
  const fresh = await readTracks().catch(() => tracks);
  const row = fresh.find((t) => String(t.id) === id);
  if (row && (row.lyrics?.length || 0) <= 4) {
    row.lyrics = parsed.lyrics;
    row.lyricTimes = parsed.lyricTimes;
    await writeTracks(fresh).catch(() => {});
  }
  return NextResponse.json({ ...parsed, source: "lrclib" });
}

/**
 * POST /api/lyrics { id, lyrics }
 * Logged-in users can add/edit a song's lyrics (plain lines, or
 * [mm:ss] timed lines for sync). Saved into the song data with
 * credit; admin can later edit/delete from the admin panel.
 */
export async function POST(req: Request) {
  const { getCurrentUser } = await import("@/lib/server/users");
  const { isAdmin } = await import("@/lib/server/auth");
  const user = await getCurrentUser().catch(() => null);
  const admin = await isAdmin();
  if (!user && !admin) {
    return NextResponse.json({ error: "Log in to add lyrics.", loginRequired: true }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as { id?: string; lyrics?: string } | null;
  const id = body?.id || "";
  const raw = (body?.lyrics || "").trim().slice(0, 20000);
  if (!id || !raw) return NextResponse.json({ error: "Lyrics are empty." }, { status: 400 });
  const parsed = parseLyrics(raw);
  if (!parsed.lyrics.length) return NextResponse.json({ error: "Lyrics are empty." }, { status: 400 });
  const credit = admin ? "Admin" : user!.name;

  if (id.startsWith("yt-")) {
    const videoId = id.slice(3);
    const all = await readJson<SongRequest[]>(REQUESTS_PATH, []).catch(() => []);
    const row = all.find((r) => r.videoId === videoId && r.status === "approved");
    if (!row) return NextResponse.json({ error: "Song not found" }, { status: 404 });
    row.lyrics = raw;
    row.lyricsBy = credit;
    await writeJson(REQUESTS_PATH, all);
    return NextResponse.json({ ...parsed, source: "user", lyricsBy: credit });
  }
  const tracks = await readTracks().catch(() => []);
  const row = tracks.find((t) => String(t.id) === id);
  if (!row) return NextResponse.json({ error: "Song not found" }, { status: 404 });
  row.lyrics = parsed.lyrics;
  row.lyricTimes = parsed.lyricTimes;
  row.lyricsBy = credit;
  await writeTracks(tracks);
  return NextResponse.json({ ...parsed, source: "user", lyricsBy: credit });
}
