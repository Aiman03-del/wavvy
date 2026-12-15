import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { isAdmin } from "@/lib/server/auth";
import { readJson, readTracks, writeTracks } from "@/lib/server/store";
import { duplicateResponse, findDuplicate } from "@/lib/server/duplicate";
import type { SongRequest } from "@/lib/agent";
import type { StoredTrack } from "@/lib/db";
import { canonicalArtist } from "@/lib/artistName";
import { getCurrentUser } from "@/lib/server/users";
import { ensureArtistPhoto } from "@/lib/server/artistPhotoFetch";

export const dynamic = "force-dynamic";

const unauthorized = () =>
  NextResponse.json({ error: "Admin login required." }, { status: 401 });

export async function GET() {
  try {
    const tracks = await readTracks();
    let changed = false;
    for (const t of tracks) {
      const artist = canonicalArtist({ artist: t.artist, title: t.title });
      if (t.artist !== artist) {
        t.artist = artist;
        changed = true;
      }
    }
    if (changed) await writeTracks(tracks).catch(() => {});
    // The admin payload carries full addedBy details, so it must never be
    // shared-cached. Only the stripped public payload gets the CDN cache.
    if (await isAdmin())
      return NextResponse.json(
        { tracks },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    return NextResponse.json(
      { tracks: tracks.map((t) => ({ ...t, addedBy: t.addedBy ? { id: "", name: t.addedBy.name } : undefined })) },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch {
    return NextResponse.json(
      { tracks: [], error: "Storage unavailable." },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as Partial<StoredTrack> | null;
  if (!body?.title?.trim() || !body?.artist?.trim() || !body?.audioUrl?.trim()) {
    return NextResponse.json(
      { error: "Title, artist and audio are required." },
      { status: 400 }
    );
  }
  try {
    new URL(body.audioUrl);
    if (body.coverUrl) new URL(body.coverUrl);
  } catch {
    return NextResponse.json({ error: "Invalid audio or cover URL." }, { status: 400 });
  }
  const track: StoredTrack = {
    id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: body.title.trim().slice(0, 160),
    artist: canonicalArtist({ artist: body.artist, title: body.title }).slice(0, 160),
    album: (body.album || "").trim().slice(0, 160),
    mood: body.mood || "Chill",
    lyrics: Array.isArray(body.lyrics) ? body.lyrics.slice(0, 300) : [],
    lyricTimes: Array.isArray(body.lyricTimes) ? body.lyricTimes : undefined,
    audioUrl: body.audioUrl.trim(),
    coverUrl: body.coverUrl?.trim() || undefined,
    createdAt: Date.now(),
    addedBy: await getCurrentUser()
      .then((u) => (u ? { id: u.id, name: u.name, email: u.email } : { id: "admin", name: "Admin" }))
      .catch(() => ({ id: "admin", name: "Admin" })),
  };
  const [tracks, requests] = await Promise.all([
    readTracks(),
    readJson<SongRequest[]>("meta/requests.json", []).catch(() => []),
  ]);
  const dup = findDuplicate(
    { title: track.title, artist: track.artist },
    requests,
    tracks
  );
  if (dup) return duplicateResponse(dup);
  tracks.unshift(track);
  await writeTracks(tracks);
  revalidatePath("/api/tracks");
  after(() => ensureArtistPhoto(track.artist));
  return NextResponse.json({ track }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | { id?: string; title?: string; artist?: string; lyrics?: string }
    | null;
  if (!body?.id || !body.title?.trim() || !body.artist?.trim()) {
    return NextResponse.json({ error: "Id, title and artist are required." }, { status: 400 });
  }
  const tracks = await readTracks();
  const track = tracks.find((t) => t.id === body.id);
  if (!track) return NextResponse.json({ error: "Track not found." }, { status: 404 });
  track.title = body.title.trim().slice(0, 160);
  track.artist = canonicalArtist({ artist: body.artist, title: body.title }).slice(0, 160);
  if (typeof body.lyrics === "string") {
    const { parseLyrics } = await import("@/lib/db");
    const parsed = parseLyrics(body.lyrics.slice(0, 20000));
    track.lyrics = parsed.lyrics;
    track.lyricTimes = parsed.lyricTimes;
  }
  await writeTracks(tracks);
  revalidatePath("/api/tracks");
  after(() => ensureArtistPhoto(track.artist));
  return NextResponse.json({ track });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const tracks = await readTracks();
  const track = tracks.find((t) => t.id === id);
  if (!track) return NextResponse.json({ error: "Track not found." }, { status: 404 });
  await writeTracks(tracks.filter((t) => t.id !== id), { allowEmpty: true });
  revalidatePath("/api/tracks");
  // Best-effort cleanup of uploaded files (external URLs are left alone).
  const blobUrls = [track.audioUrl, track.coverUrl].filter(
    (u): u is string => !!u && u.includes(".blob.vercel-storage.com/")
  );
  if (blobUrls.length) await del(blobUrls).catch(() => {});
  return NextResponse.json({ ok: true });
}
