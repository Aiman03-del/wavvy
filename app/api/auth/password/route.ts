import { NextResponse } from "next/server";
import { getCurrentUser, hashPassword, readUsers, verifyPassword, writeUsers } from "@/lib/server/users";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const current = await getCurrentUser().catch(() => null);
  if (!current) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const { currentPassword, newPassword } = (await req.json().catch(() => ({}))) as {
    currentPassword?: string; newPassword?: string;
  };
  if (!newPassword || newPassword.length < 6)
    return NextResponse.json({ error: "New password must be at least 6 characters." }, { status: 400 });
  const users = await readUsers();
  const user = users.find((u) => u.id === current.id);
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (!currentPassword || !verifyPassword(currentPassword, user.salt, user.hash))
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  const { salt, hash } = hashPassword(newPassword);
  user.salt = salt; user.hash = hash;
  await writeUsers(users);
  return NextResponse.json({ ok: true });
}
