import { NextResponse } from "next/server";
import { getCurrentUser, publicUser } from "@/lib/server/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  return NextResponse.json({ user: user ? publicUser(user) : null });
}
