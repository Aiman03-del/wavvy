import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server/auth";
import { readJson, readTracks, writeJson, writeTracks } from "@/lib/server/store";
import type { SongRequest } from "@/lib/agent";
import { artistSlug, splitArtists } from "@/lib/artistName";
import type { ArtistPhotoOverrides } from "@/lib/artistPhotos";
export const dynamic = "force-dynamic";
const REQ = "meta/requests.json";
const ARTISTS = "meta/artists.json";

/** Set (or clear, with an empty photo) an artist's photo URL override. */
export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { name?: string; photo?: string; clear?: boolean };
  if (!body.name?.trim()) return NextResponse.json({ error: "Artist name required." }, { status: 400 });
  const name = body.name.trim();
  const photo = (body.photo || "").trim();
  if (photo) {
    try {
      const url = new URL(photo);
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("bad protocol");
    } catch {
      return NextResponse.json({ error: "Invalid photo URL." }, { status: 400 });
    }
  }
  const photos: ArtistPhotoOverrides = await readJson<ArtistPhotoOverrides>(ARTISTS, {}).catch(() => ({}));
  const slug = artistSlug(name);
  // clear=true removes the override (back to the Wikipedia seed);
  // an empty photo without clear forces the initials avatar.
  if (body.clear) delete photos[slug];
  else photos[slug] = { name, photo: photo.slice(0, 600) };
  await writeJson(ARTISTS, photos);
  return NextResponse.json({ ok: true, photos });
}
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { from?: string; to?: string };
  if (!body.from?.trim() || !body.to?.trim()) return NextResponse.json({ error: "from and to required." }, { status: 400 });
  const from = body.from.trim(), to = body.to.trim();
  // Rename one singer wherever they appear, including inside a duet
  // credit ("Arijit Singh & Shreya Ghoshal" -> rename Shreya only).
  const renamed = (credit: string) => {
    const singers = splitArtists(credit);
    if (!singers.includes(from)) return null;
    return [...new Set(singers.map((n) => (n === from ? to : n)))].join(" & ");
  };
  const tracks = await readTracks().catch(() => []);
  let changed = 0;
  tracks.forEach((t) => { const next = renamed(t.artist); if (next) { t.artist = next; changed++; } });
  if (changed) await writeTracks(tracks);
  const requests = await readJson<SongRequest[]>(REQ, []).catch(() => []);
  let rChanged = 0;
  requests.forEach((r) => { const next = renamed(r.artist || r.channel); if (next) { r.artist = next; (r as SongRequest & { manualEdit?: boolean }).manualEdit = true; rChanged++; } });
  if (rChanged) await writeJson(REQ, requests);
  return NextResponse.json({ ok: true, changed: changed + rChanged });
}
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const name = new URL(req.url).searchParams.get("name");
  if (!name) return NextResponse.json({ error: "Artist name required." }, { status: 400 });
  // Delete removes every song this singer is on, duets included.
  const tracks = await readTracks().catch(() => []);
  const keptTracks = tracks.filter((t) => !splitArtists(t.artist).includes(name));
  if (keptTracks.length !== tracks.length) await writeTracks(keptTracks);
  const requests = await readJson<SongRequest[]>(REQ, []).catch(() => []);
  const keptReq = requests.filter((r) => !splitArtists(r.artist || r.channel).includes(name));
  if (keptReq.length !== requests.length) await writeJson(REQ, keptReq);
  return NextResponse.json({ ok: true, deleted: (tracks.length - keptTracks.length) + (requests.length - keptReq.length) });
}
