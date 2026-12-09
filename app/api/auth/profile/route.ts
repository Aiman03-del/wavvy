import { NextResponse } from "next/server";
import { getCurrentUser, publicUser, readUsers, setUserCookie, writeUsers } from "@/lib/server/users";
export const dynamic = "force-dynamic";
export async function PATCH(req: Request) {
  const current = await getCurrentUser().catch(() => null);
  if (!current) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  if (!name?.trim()) return NextResponse.json({ error: "Enter a name." }, { status: 400 });
  const users = await readUsers();
  const user = users.find((u) => u.id === current.id);
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  user.name = name.trim().slice(0, 60);
  await writeUsers(users);
  await setUserCookie(user);
  return NextResponse.json({ user: publicUser(user) });
}
