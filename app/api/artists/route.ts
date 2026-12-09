import { NextResponse } from "next/server";
import { readJson } from "@/lib/server/store";
import type { ArtistPhotoOverrides } from "@/lib/artistPhotos";

export const dynamic = "force-dynamic";

/**
 * Admin-set artist photo overrides (Blob meta/artists.json), keyed by
 * artist slug. Public read; the built-in Wikipedia seed photos live in
 * lib/artistPhotos.ts and are merged client-side (override wins).
 */
export async function GET() {
  const photos = await readJson<ArtistPhotoOverrides>(
    "meta/artists.json",
    {}
  ).catch(() => ({}));
  return NextResponse.json({
    photos: photos && typeof photos === "object" ? photos : {},
  });
}
