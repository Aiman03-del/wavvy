import type { Track } from "@/lib/tracks";

/**
 * Offline downloads — uploaded-audio songs only.
 *
 * The audio file is stored in Cache Storage ("wavvy-offline-v1", which
 * the service worker never deletes) and played back from a blob URL,
 * so it works with no connection at all. YouTube-embed songs are
 * deliberately excluded: YouTube's rules do not allow downloading or
 * caching their audio, so those always need internet.
 */
export const OFFLINE_CACHE = "wavvy-offline-v1";
const IDS_KEY = "wavvy-offline-ids";

export const canDownloadOffline = (t: Track) => Boolean(t.src) && !t.youtubeId;

export function offlineIds(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(IDS_KEY) || "[]") as string[]);
  } catch {
    return new Set();
  }
}

function saveIds(ids: Set<string>) {
  try {
    localStorage.setItem(IDS_KEY, JSON.stringify([...ids]));
  } catch {}
  window.dispatchEvent(new Event("wavvy:offline-changed"));
}

export async function isDownloaded(track: Track): Promise<boolean> {
  if (!canDownloadOffline(track) || !("caches" in window)) return false;
  try {
    const cache = await caches.open(OFFLINE_CACHE);
    return Boolean(await cache.match(track.src));
  } catch {
    return false;
  }
}

/** Download an uploaded song for offline playback. Throws with a
 *  user-readable message on failure (e.g. storage full / no network). */
export async function downloadOffline(track: Track): Promise<void> {
  if (!canDownloadOffline(track)) {
    throw new Error("YouTube songs can't be downloaded — only uploaded songs can play offline.");
  }
  if (!("caches" in window)) throw new Error("Offline downloads aren't supported in this browser.");
  // Ask the browser to keep our storage (best effort, no prompt on Chrome).
  try {
    await navigator.storage?.persist?.();
  } catch {}
  const cache = await caches.open(OFFLINE_CACHE);
  const res = await fetch(track.src);
  if (!res.ok) throw new Error(`Download failed (HTTP ${res.status}). Check your connection and try again.`);
  await cache.put(track.src, res);
  const ids = offlineIds();
  ids.add(String(track.id));
  saveIds(ids);
}

export async function removeOffline(track: Track): Promise<void> {
  try {
    const cache = await caches.open(OFFLINE_CACHE);
    await cache.delete(track.src);
  } catch {}
  const ids = offlineIds();
  ids.delete(String(track.id));
  saveIds(ids);
}

/** Blob URL for a downloaded song, or null if it isn't downloaded. */
export async function offlineObjectUrl(src: string): Promise<string | null> {
  if (!src || !("caches" in window)) return null;
  try {
    const cache = await caches.open(OFFLINE_CACHE);
    const hit = await cache.match(src);
    if (!hit) return null;
    return URL.createObjectURL(await hit.blob());
  } catch {
    return null;
  }
}
