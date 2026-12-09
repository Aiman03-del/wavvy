import { NextResponse } from "next/server";
import { publicUser, readUsers, setUserCookie, verifyPassword } from "@/lib/server/users";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email, password } = (await req.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };
  const cleanEmail = (email || "").trim().toLowerCase();
  // Blob reads can lag a few seconds after register/password-change;
  // retry briefly before rejecting so a fresh login never looks wrong.
  let user;
  for (let attempt = 0; attempt < 4; attempt++) {
    const users = await readUsers().catch(() => []);
    user = users.find((u) => u.email === cleanEmail);
    if (user && password && verifyPassword(password, user.salt, user.hash)) break;
    if (attempt < 3) await new Promise((r) => setTimeout(r, 1500));
  }
  if (!user || !password || !verifyPassword(password, user.salt, user.hash)) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }
  await setUserCookie(user);
  return NextResponse.json({ user: publicUser(user) });
}
