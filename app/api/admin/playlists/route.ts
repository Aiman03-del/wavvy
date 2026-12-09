import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server/auth";
import { readPlaylists, readUsers, writePlaylists } from "@/lib/server/users";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const [playlists, users] = await Promise.all([readPlaylists().catch(() => []), readUsers().catch(() => [])]);
  return NextResponse.json({ playlists: playlists.map((p) => ({ ...p, ownerName: users.find((u) => u.id === p.userId)?.name || "Deleted user", ownerEmail: users.find((u) => u.id === p.userId)?.email || "" })).sort((a, b) => b.createdAt - a.createdAt) });
}
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { id?: string; name?: string; songIds?: string[] };
  if (!body.id) return NextResponse.json({ error: "Playlist id required." }, { status: 400 });
  const playlists = await readPlaylists().catch(() => []);
  const pl = playlists.find((p) => p.id === body.id);
  if (!pl) return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
  if (body.name !== undefined) {
    if (!body.name.trim()) return NextResponse.json({ error: "Name cannot be empty." }, { status: 400 });
    pl.name = body.name.trim();
  }
  if (Array.isArray(body.songIds)) pl.songIds = body.songIds.filter((x) => typeof x === "string");
  await writePlaylists(playlists);
  return NextResponse.json({ ok: true, playlist: pl });
}
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Playlist id required." }, { status: 400 });
  const playlists = await readPlaylists().catch(() => []);
  if (!playlists.some((p) => p.id === id)) return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
  await writePlaylists(playlists.filter((p) => p.id !== id));
  return NextResponse.json({ ok: true });
}
