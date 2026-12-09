import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { readJson, writeJson } from "@/lib/server/store";

export type User = {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  createdAt: number;
};

export type UserPlaylist = {
  id: string;
  userId: string;
  name: string;
  songIds: string[];
  createdAt: number;
};

const USERS_PATH = "meta/users.json";
const PLAYLISTS_PATH = "meta/playlists.json";
export const USER_COOKIE = "wavvy_user";

export const readUsers = () => readJson<User[]>(USERS_PATH, []);
export const writeUsers = (u: User[]) => writeJson(USERS_PATH, u);
export const readPlaylists = () => readJson<UserPlaylist[]>(PLAYLISTS_PATH, []);
export const writePlaylists = (p: UserPlaylist[]) => writeJson(PLAYLISTS_PATH, p);

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, hash: string): boolean {
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function secret(): string {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "wavvy";
}
function sign(payload: string): string {
  return createHmac("sha256", secret()).update(`wavvy-user:${payload}`).digest("hex");
}

/**
 * Session cookie carries the signed public profile (id/name/email), so
 * /api/auth/me does not depend on reading users.json from Blob right
 * after register — Blob reads are eventually consistent for a few
 * seconds, which made a fresh login look logged out.
 */
export async function setUserCookie(user: Pick<User, "id" | "name" | "email">) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, name: user.name, email: user.email })
  ).toString("base64url");
  const jar = await cookies();
  jar.set(USER_COOKIE, `v2.${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearUserCookie() {
  const jar = await cookies();
  jar.set(USER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const value = jar.get(USER_COOKIE)?.value || "";
  const parts = value.split(".");
  const verify = (payload: string, signature: string) => {
    const a = Buffer.from(signature);
    const b = Buffer.from(sign(payload));
    return a.length === b.length && timingSafeEqual(a, b);
  };
  if (parts[0] === "v2" && parts.length === 3) {
    const [, payload, signature] = parts;
    if (!verify(payload, signature)) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
        id: string; name: string; email: string;
      };
      if (!data.id || !data.email) return null;
      return { ...data, salt: "", hash: "", createdAt: 0 };
    } catch { return null; }
  }
  // Legacy cookie: "<userId>.<signature>" — resolve via Blob.
  const [userId, signature] = parts;
  if (!userId || !signature || !verify(userId, signature)) return null;
  const users = await readUsers().catch(() => []);
  return users.find((u) => u.id === userId) || null;
}

export const publicUser = (u: User) => ({ id: u.id, name: u.name, email: u.email });
