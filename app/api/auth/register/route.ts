import { NextResponse } from "next/server";
import { hashPassword, publicUser, readUsers, setUserCookie, writeUsers } from "@/lib/server/users";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { name, email, password } = (await req.json().catch(() => ({}))) as {
    name?: string;
    email?: string;
    password?: string;
  };
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return NextResponse.json({ error: "Enter your name and a valid email." }, { status: 400 });
  }
  if (!password || password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }
  // Blob is eventually consistent: a just-registered user may not show in
  // the first read, which allowed duplicate emails and overwrote the list.
  // Re-read after a short delay and merge before checking/writing.
  const first = await readUsers();
  await new Promise((r) => setTimeout(r, 1500));
  const second = await readUsers();
  const byId = new Map([...first, ...second].map((u) => [u.id, u]));
  const users = [...byId.values()];
  if (users.some((u) => u.email === cleanEmail)) {
    return NextResponse.json({ error: "An account with this email already exists. Log in instead." }, { status: 409 });
  }
  const { salt, hash } = hashPassword(password);
  const user = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim().slice(0, 60),
    email: cleanEmail,
    salt,
    hash,
    createdAt: Date.now(),
  };
  users.push(user);
  await writeUsers(users);
  await setUserCookie(user);
  return NextResponse.json({ user: publicUser(user) }, { status: 201 });
}
