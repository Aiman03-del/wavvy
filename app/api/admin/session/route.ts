import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ authed: await isAdmin() });
}
