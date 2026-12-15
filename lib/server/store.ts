import { head, put } from "@vercel/blob";
import type { StoredTrack } from "@/lib/db";

/**
 * Track metadata lives as one JSON document in Vercel Blob
 * (meta/tracks.json); audio/cover files are separate blobs.
 * Simple and free-tier friendly for a showcase catalog.
 */

const META_PATH = "meta/tracks.json";

export async function readTracks(): Promise<StoredTrack[]> {
  const meta = await head(META_PATH).catch(() => null);
  if (!meta) return [];
  // Cache-bust with the blob's upload time so edits show immediately.
  const res = await fetch(`${meta.url}?v=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = (await res.json()) as StoredTrack[];
  return Array.isArray(data) ? data : [];
}

export async function writeTracks(
  tracks: StoredTrack[],
  opts?: { allowEmpty?: boolean }
): Promise<void> {
  // Safety: never wipe a non-empty catalog with an empty write caused by
  // a transient read failure (readTracks returns [] on fetch errors).
  if (!tracks.length && !opts?.allowEmpty) {
    const existing = await readTracks().catch(() => []);
    if (existing.length)
      throw new Error("Refusing to overwrite non-empty track catalog with empty list.");
  }
  await put(META_PATH, JSON.stringify(tracks), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
}

/** Generic JSON document in Blob (used for song requests). */
export async function readJson<T>(path: string, fallback: T): Promise<T> {
  const meta = await head(path).catch(() => null);
  if (!meta) return fallback;
  const res = await fetch(`${meta.url}?v=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) return fallback;
  return (await res.json()) as T;
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await put(path, JSON.stringify(value), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
}
