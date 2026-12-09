import { NextResponse } from "next/server";
import { getCurrentUser, readPlaylists, writePlaylists } from "@/lib/server/users";

export const dynamic = "force-dynamic";
const unauthorized = () =>
  NextResponse.json({ error: "Log in to create playlists." }, { status: 401 });

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const all = await readPlaylists().catch(() => []);
  if (id) {
    const playlist = all.find((p) => p.id === id);
    if (!playlist) return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
    const user = await getCurrentUser().catch(() => null);
    return NextResponse.json({ playlist, owner: user?.id === playlist.userId });
  }
  const user = await getCurrentUser().catch(() => null);
  if (!user) return NextResponse.json({ playlists: [] });
  return NextResponse.json({
    playlists: all.filter((p) => p.userId === user.id).sort((a, b) => b.createdAt - a.createdAt),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return unauthorized();
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  const all = await readPlaylists();
  const playlist = {
    id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId: user.id,
    name: (name || "").trim().slice(0, 80) || `My Playlist #${all.filter((p) => p.userId === user.id).length + 1}`,
    songIds: [] as string[],
    createdAt: Date.now(),
  };
  all.unshift(playlist);
  await writePlaylists(all);
  return NextResponse.json({ playlist }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    addSongId?: string;
    removeSongId?: string;
  };
  const all = await readPlaylists();
  const playlist = all.find((p) => p.id === body.id && p.userId === user.id);
  if (!playlist) return NextResponse.json({ error: "Playlist not found." }, { status: 404 });
  if (typeof body.name === "string" && body.name.trim()) playlist.name = body.name.trim().slice(0, 80);
  if (body.addSongId && !playlist.songIds.includes(body.addSongId)) {
    playlist.songIds.push(body.addSongId);
  }
  if (body.removeSongId) {
    playlist.songIds = playlist.songIds.filter((s) => s !== body.removeSongId);
  }
  await writePlaylists(all);
  return NextResponse.json({ playlist });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return unauthorized();
  const id = new URL(req.url).searchParams.get("id");
  const all = await readPlaylists();
  await writePlaylists(all.filter((p) => !(p.id === id && p.userId === user.id)));
  return NextResponse.json({ ok: true });
}
