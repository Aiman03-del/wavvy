import type { Track } from "@/lib/tracks";
import type { SongRequest } from "@/lib/agent";
import { storedToTrack, type StoredTrack } from "@/lib/db";
import { artistSlug, canonicalArtist, splitArtists } from "@/lib/artistName";
import { artistPhoto, type ArtistPhotoOverrides } from "@/lib/artistPhotos";

export { artistSlug };

/**
 * Artist profiles are derived from the library: the moment a song is added
 * (admin upload or an approved agent request), its artist automatically has
 * a profile at /artist/[slug]. No separate registration step.
 */
export function slugify(name: string): string {
  return artistSlug(name);
}

export type ArtistSong = Track & { addedAt: number };

export function requestToArtistSong(r: SongRequest): ArtistSong {
  return {
    id: `yt-${r.videoId}`,
    title: r.title,
    artist: r.artist || canonicalArtist({ channel: r.channel, title: r.title, query: r.query }),
    album: "Trending on Wavvy",
    mood: r.mood || "Chill",
    plays: "",
    src: "",
    cover: r.thumbnail,
    gradient: "#17365f",
    glow: "transparent",
    lyrics: r.lyrics ? r.lyrics.split(/\r?\n/).filter(Boolean) : [],
    youtubeId: r.videoId,
    durationSec: r.duration,
    addedAt: r.createdAt || 0,
  };
}

export function uploadedToArtistSong(t: StoredTrack): ArtistSong {
  const song = storedToTrack(t);
  return {
    ...song,
    artist: canonicalArtist({ artist: t.artist, title: t.title }),
    addedAt: t.createdAt || 0,
  };
}

export type ArtistProfile = {
  name: string;
  slug: string;
  /** Song thumbnail (kept for reference; profiles show `photo`). */
  cover?: string;
  /** The artist's own portrait, if one is known. */
  photo?: string;
  songs: ArtistSong[];
};

export function buildArtists(
  songs: ArtistSong[],
  photoOverrides?: ArtistPhotoOverrides | null
): ArtistProfile[] {
  const map = new Map<string, ArtistProfile>();
  for (const song of songs) {
    // One profile per singer, however the name was spelled when added.
    // A duet credit ("Arijit Singh & Shreya Ghoshal") is not its own
    // artist: the song goes on EACH singer's profile.
    for (const name of splitArtists(song.artist)) {
      const slug = artistSlug(name);
      const existing = map.get(slug);
      if (existing) {
        if (!existing.songs.some((s) => String(s.id) === String(song.id))) existing.songs.push(song);
        if (!existing.cover && song.cover) existing.cover = song.cover;
        if (!existing.photo) existing.photo = artistPhoto(name, photoOverrides);
      } else {
        map.set(slug, { name, slug, cover: song.cover, photo: artistPhoto(name, photoOverrides), songs: [song] });
      }
    }
  }
  return [...map.values()];
}
