import { readTracks, readJson } from "@/lib/server/store";
import { readPlaylists } from "@/lib/server/users";
import type { SongRequest } from "@/lib/agent";
import { canonicalArtist, artistSlug, splitArtists, primaryArtist } from "@/lib/artistName";
import { artistPhoto, type ArtistPhotoOverrides } from "@/lib/artistPhotos";
import { songSlug } from "@/lib/seo";

/** Server-side catalog for SEO pages, sitemap and OG metadata. */
export type CatalogSong = {
  slug: string;
  title: string;
  artist: string;
  artistSlug: string;
  thumbnail?: string;
  mood?: string;
  durationSec?: number;
  createdAt: number;
};

export async function getCatalogSongs(): Promise<CatalogSong[]> {
  const [tracks, requests] = await Promise.all([
    readTracks().catch(() => []),
    readJson<SongRequest[]>("meta/requests.json", []).catch(() => []),
  ]);
  const songs: CatalogSong[] = [];
  for (const r of requests) {
    if (r.status !== "approved") continue;
    const artist = r.artist || canonicalArtist({ channel: r.channel, title: r.title, query: r.query });
    songs.push({
      slug: songSlug(r.title, `yt-${r.videoId}`),
      title: r.title, artist, artistSlug: artistSlug(primaryArtist(artist)),
      thumbnail: r.thumbnail?.replace(/mqdefault\.jpg$/, "hqdefault.jpg"),
      mood: r.mood, durationSec: r.duration, createdAt: r.createdAt || 0,
    });
  }
  for (const t of tracks) {
    const artist = canonicalArtist({ artist: t.artist, title: t.title });
    songs.push({
      slug: songSlug(t.title, t.id),
      title: t.title, artist, artistSlug: artistSlug(primaryArtist(artist)),
      thumbnail: t.coverUrl, mood: t.mood, createdAt: t.createdAt || 0,
    });
  }
  return songs.sort((a, b) => b.createdAt - a.createdAt);
}

export async function findSong(slug: string): Promise<CatalogSong | null> {
  const songs = await getCatalogSongs();
  return songs.find((s) => s.slug === slug) || null;
}

export type CatalogArtist = { name: string; slug: string; photo?: string; cover?: string; count: number };
export async function getCatalogArtists(): Promise<CatalogArtist[]> {
  const [songs, overrides] = await Promise.all([
    getCatalogSongs(),
    readJson<ArtistPhotoOverrides>("meta/artists.json", {}).catch(() => ({})),
  ]);
  const map = new Map<string, CatalogArtist>();
  for (const s of songs) {
    // Duet = one catalog artist per singer (sitemap/photo backfill),
    // never a combined "A & B" page.
    for (const name of splitArtists(s.artist)) {
      const slug = artistSlug(name);
      const ex = map.get(slug);
      if (ex) {
        ex.count++;
        if (!ex.cover && s.thumbnail) ex.cover = s.thumbnail;
        if (!ex.photo) ex.photo = artistPhoto(name, overrides);
      } else map.set(slug, { name, slug, photo: artistPhoto(name, overrides), cover: s.thumbnail, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export async function findPlaylist(id: string) {
  const all = await readPlaylists().catch(() => []);
  return all.find((p) => p.id === id) || null;
}
