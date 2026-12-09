import { after, NextResponse } from "next/server";
import { readJson } from "@/lib/server/store";
import type { ArtistPhotoOverrides } from "@/lib/artistPhotos";
import { getCatalogArtists } from "@/lib/server/catalog";
import { ensureArtistPhotos } from "@/lib/server/artistPhotoFetch";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Artist photos (Blob meta/artists.json), keyed by artist slug: admin
 * overrides plus auto-fetched real portraits. Public read; the built-in
 * Wikipedia seed photos live in lib/artistPhotos.ts and are merged
 * client-side (override wins).
 *
 * Missing photos are backfilled in the background on every read (small
 * batch), so a newly added artist gets a portrait without anyone doing
 * anything. `?backfill=N` runs a bigger batch synchronously (used to
 * backfill the whole library / verify) and reports what was added.
 */
export async function GET(req: Request) {
  const backfill = Number(new URL(req.url).searchParams.get("backfill") || 0);
  if (backfill > 0) {
    const artists = await getCatalogArtists().catch(() => []);
    const { photos, added, missed } = await ensureArtistPhotos(
      artists.map((a) => a.name),
      Math.min(backfill, 40)
    );
    return NextResponse.json({ photos, added, missed });
  }
  const photos = await readJson<ArtistPhotoOverrides>(
    "meta/artists.json",
    {}
  ).catch(() => ({}));
  after(async () => {
    const artists = await getCatalogArtists().catch(() => []);
    await ensureArtistPhotos(artists.map((a) => a.name), 6).catch(() => {});
  });
  return NextResponse.json({
    photos: photos && typeof photos === "object" ? photos : {},
  });
}
