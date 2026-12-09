import { artistSlug } from "@/lib/artistName";

/**
 * Artist portraits (the singer's own photo, never a song thumbnail).
 *
 * Seed photos come from Wikipedia / Wikimedia Commons (free licences),
 * fetched via the Wikipedia pageimages API on 2026-12-09. The admin can
 * override any of them in /admin/artists — overrides live server-side in
 * Blob (meta/artists.json) and are served by /api/artists. Artists with
 * no photo anywhere fall back to an initials avatar.
 *
 * Keys are artist slugs (see artistSlug), so spelling variants of the
 * same singer share one photo. Duos use the first-billed singer.
 */
export const ARTIST_PHOTOS: Record<string, string> = {
  "the-1975":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Glasto2025-154_-_54645745478.jpg/500px-Glasto2025-154_-_54645745478.jpg",
  // Duo: first-billed singer's photo.
  "shawn-mendes-and-camila-cabello":
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/191125_Shawn_Mendes_at_the_2019_American_Music_Awards.png",
  "shawn-mendes":
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/191125_Shawn_Mendes_at_the_2019_American_Music_Awards.png",
  "camila-cabello":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/27th_Latin_GRAMMY_Awards_-_Red_Carpet_0261_-_Camila_Cabello_%28cropped%29.jpg/500px-27th_Latin_GRAMMY_Awards_-_Red_Carpet_0261_-_Camila_Cabello_%28cropped%29.jpg",
  "benson-boone":
    "https://upload.wikimedia.org/wikipedia/commons/1/11/Benson_Boone_Press_Copy_Warner_Records_%28cropped%29.png",
  "rose-and-bruno-mars":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Blackpink_Ros%C3%A9_Rimowa_1.jpg/500px-Blackpink_Ros%C3%A9_Rimowa_1.jpg",
  rose: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Blackpink_Ros%C3%A9_Rimowa_1.jpg/500px-Blackpink_Ros%C3%A9_Rimowa_1.jpg",
  // Slug form after the alias normalisation drops the "&".
  "rose-bruno-mars":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Blackpink_Ros%C3%A9_Rimowa_1.jpg/500px-Blackpink_Ros%C3%A9_Rimowa_1.jpg",
  "bruno-mars":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/BrunoMars24KMagicWorldTourLive_%28cropped%29.jpg/500px-BrunoMars24KMagicWorldTourLive_%28cropped%29.jpg",
  "sabrina-carpenter":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Sabrina_Carpenter_-_O2_Arena_2025_-_086_%28cropped_2%29.jpg/500px-Sabrina_Carpenter_-_O2_Arena_2025_-_086_%28cropped_2%29.jpg",
  "billie-eilish":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/BillieEilishO2140725-39_-_54665577407_%28cropped%29.jpg/500px-BillieEilishO2140725-39_-_54665577407_%28cropped%29.jpg",
  "imran-mahmudul":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Imran_Mahmudul.jpg/500px-Imran_Mahmudul.jpg",
  // bn.wikipedia (en.wikipedia has no photo for him).
  "arman-alif":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Arman_Alif_1.jpg/500px-Arman_Alif_1.jpg",
  "coke-studio-bangla":
    "https://upload.wikimedia.org/wikipedia/commons/3/38/Coke_Studio_Bangla.jpg",
  // Duo: Kona (Dilshad Nahar Kona) is first-billed.
  "kona-and-akassh":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Kona_Meril_Prothom_Alo_Awards_2025.jpg/500px-Kona_Meril_Prothom_Alo_Awards_2025.jpg",
  kona: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Kona_Meril_Prothom_Alo_Awards_2025.jpg/500px-Kona_Meril_Prothom_Alo_Awards_2025.jpg",
  "teddy-swims":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Teddy_Swims_Warner_Records_%28cropped%29.jpg/500px-Teddy_Swims_Warner_Records_%28cropped%29.jpg",
  "lady-gaga":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Lady_Gaga_at_Joe_Biden%27s_inauguration_%28cropped_5%29.jpg/500px-Lady_Gaga_at_Joe_Biden%27s_inauguration_%28cropped_5%29.jpg",
  "lady-gaga-bruno-mars":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Lady_Gaga_at_Joe_Biden%27s_inauguration_%28cropped_5%29.jpg/500px-Lady_Gaga_at_Joe_Biden%27s_inauguration_%28cropped_5%29.jpg",
  "lady-gaga-and-bruno-mars":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Lady_Gaga_at_Joe_Biden%27s_inauguration_%28cropped_5%29.jpg/500px-Lady_Gaga_at_Joe_Biden%27s_inauguration_%28cropped_5%29.jpg",
  "ed-sheeran":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Ed_Sheeran_2022_%283x4_crop%29.jpg/500px-Ed_Sheeran_2022_%283x4_crop%29.jpg",
  // Known singers not in the library yet, so their first song lands
  // with a photo already in place.
  "arijit-singh":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Arijit_singh_in_2026.jpg/500px-Arijit_singh_in_2026.jpg",
  "tahsan-khan":
    "https://upload.wikimedia.org/wikipedia/commons/b/b2/Tahsan_Khan_%282%29.png",
  "habib-wahid":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Habib_Wahid_in_2022.jpg/500px-Habib_Wahid_in_2022.jpg",
  "minar-rahman":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Minar_Rahman_portrait_2017.jpg/500px-Minar_Rahman_portrait_2017.jpg",
  "shreya-ghoshal":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Shreya_Ghoshal_Behindwoods_Gold_Icons_Awards_2023_%28cropped%29.jpg/500px-Shreya_Ghoshal_Behindwoods_Gold_Icons_Awards_2023_%28cropped%29.jpg",
  "atif-aslam":
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Atif_Aslam_at_Badlapur_%28cropped%29.jpg/500px-Atif_Aslam_at_Badlapur_%28cropped%29.jpg",
  // No free photo found on Wikipedia/Commons (checked 2026-12-09):
  // Pritom Hasan, Nishant Mukta, Rito Riba -> initials avatar until the
  // admin sets a photo URL in /admin/artists.
};

/**
 * Photo overrides from Blob, keyed by artist slug. Entries are either
 * admin-set (win over everything; empty photo = locked initials) or
 * auto-fetched real portraits (source recorded; miss = checked, none
 * found yet, retried after 30 days). See lib/server/artistPhotoFetch.ts.
 */
export type ArtistPhotoOverrides = Record<
  string,
  {
    name: string;
    photo: string;
    source?: string;
    auto?: boolean;
    miss?: boolean;
    checkedAt?: number;
  }
>;

/** Effective photo for an artist: admin override first, then the seed. */
export function artistPhoto(
  nameOrSlug: string,
  overrides?: ArtistPhotoOverrides | null
): string | undefined {
  const slug = artistSlug(nameOrSlug);
  // An override entry with an empty photo means "force initials".
  if (overrides && slug in overrides) return overrides[slug].photo || undefined;
  return ARTIST_PHOTOS[slug] || undefined;
}

/** "Billie Eilish" -> "BE", "ROSÉ & Bruno Mars" -> "RB". */
export function artistInitials(name: string): string {
  return name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter((w) => /[A-Za-z\u00C0-\u024F\u0980-\u09FF]/.test(w))
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}
