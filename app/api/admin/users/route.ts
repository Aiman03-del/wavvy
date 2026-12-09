import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server/auth";
import { readPlaylists, readUsers } from "@/lib/server/users";
import { readJson, readTracks } from "@/lib/server/store";
import type { SongRequest } from "@/lib/agent";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const [users, playlists, requests, tracks] = await Promise.all([
    readUsers().catch(() => []),
    readPlaylists().catch(() => []),
    readJson<SongRequest[]>("meta/requests.json", []).catch(() => []),
    readTracks().catch(() => []),
  ]);
  return NextResponse.json({
    users: users
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        createdAt: u.createdAt,
        songsAdded:
          requests.filter((r) => r.addedBy?.id === u.id).length +
          tracks.filter((t) => t.addedBy?.id === u.id).length,
        playlists: playlists.filter((p) => p.userId === u.id).length,
      }))
      .sort((a, b) => b.createdAt - a.createdAt),
  });
}

import { hashPassword, writePlaylists, writeUsers } from "@/lib/server/users";

export async function PATCH(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    id?: string; name?: string; email?: string; password?: string;
  };
  if (!body.id) return NextResponse.json({ error: "User id required." }, { status: 400 });
  const users = await readUsers().catch(() => []);
  const user = users.find((u) => u.id === body.id);
  if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
  if (body.name !== undefined) {
    if (!body.name.trim()) return NextResponse.json({ error: "Name cannot be empty." }, { status: 400 });
    user.name = body.name.trim();
  }
  if (body.email !== undefined) {
    const email = body.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return NextResponse.json({ error: "Invalid email." }, { status: 400 });
    if (users.some((u) => u.id !== user.id && u.email === email))
      return NextResponse.json({ error: "Another user already uses that email." }, { status: 409 });
    user.email = email;
  }
  if (body.password !== undefined) {
    if (body.password.length < 6)
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    const { salt, hash } = hashPassword(body.password);
    user.salt = salt; user.hash = hash;
  }
  await writeUsers(users);
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "User id required." }, { status: 400 });
  const users = await readUsers().catch(() => []);
  if (!users.some((u) => u.id === id))
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  await writeUsers(users.filter((u) => u.id !== id));
  const playlists = await readPlaylists().catch(() => []);
  await writePlaylists(playlists.filter((p) => p.userId !== id));
  return NextResponse.json({ ok: true });
}
