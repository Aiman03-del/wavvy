import { NextResponse } from "next/server";
import { clearUserCookie } from "@/lib/server/users";

export const dynamic = "force-dynamic";

export async function POST() {
  await clearUserCookie();
  return NextResponse.json({ ok: true });
}
