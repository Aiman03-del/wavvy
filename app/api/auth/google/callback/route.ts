import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { setAdminCookie } from "@/lib/server/auth";
import { hashPassword, readUsers, setUserCookie, writeUsers } from "@/lib/server/users";

export const dynamic = "force-dynamic";

// Google accounts that also get the admin cookie on sign-in.
const ADMIN_GOOGLE_EMAILS = new Set(["ausiaam83@gmail.com"]);

function fail(origin: string, next: string, error: string) {
  return NextResponse.redirect(
    new URL(`/login?error=${error}&next=${encodeURIComponent(next)}`, origin)
  );
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const jar = await cookies();
  const nextCookie = jar.get("wavvy_google_next")?.value || "/";
  const next =
    nextCookie.startsWith("/") && !nextCookie.startsWith("//") ? nextCookie : "/";
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = jar.get("wavvy_google_state")?.value;
  if (!code || !state || !expectedState || state !== expectedState) {
    return fail(url.origin, next, "google_failed");
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail(url.origin, next, "google_not_configured");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  }).catch(() => null);
  if (!tokenRes?.ok) return fail(url.origin, next, "google_failed");
  const token = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
  if (!token.access_token) return fail(url.origin, next, "google_failed");

  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  }).catch(() => null);
  if (!infoRes?.ok) return fail(url.origin, next, "google_failed");
  const info = (await infoRes.json().catch(() => ({}))) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  const email = (info.email || "").trim().toLowerCase();
  if (!email || info.email_verified === false) return fail(url.origin, next, "google_failed");

  // Find or create the Wavvy account for this Google email.
  const first = await readUsers().catch(() => []);
  await new Promise((r) => setTimeout(r, 1200));
  const second = await readUsers().catch(() => []);
  const byId = new Map([...first, ...second].map((u) => [u.id, u]));
  const users = [...byId.values()];
  let user = users.find((u) => u.email === email);
  if (!user) {
    const { salt, hash } = hashPassword(randomBytes(32).toString("hex"));
    user = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: (info.name || email.split("@")[0]).slice(0, 60),
      email,
      salt,
      hash,
      createdAt: Date.now(),
    };
    users.push(user);
    await writeUsers(users).catch(() => {});
  }
  await setUserCookie(user);

  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const isAdminAccount = ADMIN_GOOGLE_EMAILS.has(email) || (adminEmail !== "" && email === adminEmail);
  if (isAdminAccount) await setAdminCookie();

  const dest = next !== "/" ? next : isAdminAccount ? "/admin" : "/";
  const res = NextResponse.redirect(new URL(dest, url.origin));
  res.cookies.set("wavvy_google_state", "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set("wavvy_google_next", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
