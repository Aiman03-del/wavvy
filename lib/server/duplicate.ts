import { NextResponse } from "next/server";
import type { SongRequest } from "@/lib/agent";
import { canonicalArtist, isLabelName } from "@/lib/artistName";
import type { StoredTrack } from "@/lib/db";
import { existingSong, songDupKey, type ExistingSong } from "@/lib/duplicate";

/**
 * Server duplicate guard: the same song can never be added twice.
 * Checks the YouTube videoId first, then normalized title+artist,
 * against every approved requested song and every uploaded track.
 */

export function requestArtist(r: SongRequest): string {
  return r.artist && !isLabelName(r.artist) && r.artist !== "Unknown Artist"
    ? r.artist
    : canonicalArtist({ channel: r.channel, title: r.title, query: r.query });
}

export function findDuplicate(
  candidate: { videoId?: string; title: string; artist: string },
  requests: SongRequest[],
  tracks: StoredTrack[],
  excludeId?: string
): ExistingSong | null {
  const approved = requests.filter(
    (r) => r.status === "approved" && r.id !== excludeId
  );
  // 1) Same YouTube video.
  if (candidate.videoId) {
    const byVideo = approved.find((r) => r.videoId === candidate.videoId);
    if (byVideo) {
      return existingSong({
        id: byVideo.id,
        title: byVideo.title,
        artist: requestArtist(byVideo),
        videoId: byVideo.videoId,
      });
    }
  }
  // 2) Same normalized title + artist (different upload of same song).
  const key = songDupKey(candidate.title, candidate.artist);
  if (!key) return null;
  for (const r of approved) {
    const artist = requestArtist(r);
    if (songDupKey(r.title, artist) === key) {
      return existingSong({ id: r.id, title: r.title, artist, videoId: r.videoId });
    }
  }
  for (const t of tracks) {
    if (t.id === excludeId) continue;
    const artist = canonicalArtist({ artist: t.artist, title: t.title });
    if (songDupKey(t.title, artist) === key) {
      return existingSong({ id: t.id, title: t.title, artist });
    }
  }
  return null;
}

/** 409 response: "already exists" + link to the existing song. */
export function duplicateResponse(existing: ExistingSong, request?: SongRequest) {
  return NextResponse.json(
    {
      duplicate: true,
      error: `Already exists in Wavvy: “${existing.title}” by ${existing.artist}.`,
      message: "This song is already in Wavvy — it cannot be added twice.",
      existing,
      ...(request ? { request } : {}),
    },
    { status: 409 }
  );
}
