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
  // Backfilled 2026-12-09 by the auto-fetch (Wikipedia / Deezer /
  // MusicBrainz-Wikidata, real portraits only) so the whole current
  // library has photos even before the next deploy's runtime backfill.
  "alex-warren": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Image_Alex_W_%28cropped%29.jpg/500px-Image_Alex_W_%28cropped%29.jpg", // Alex Warren (wikipedia-en)
  "ali-sethi-and-shae-gill": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Ali_Sethi.jpg/500px-Ali_Sethi.jpg", // Ali Sethi & Shae Gill (wikipedia-en)
  "annural-khalid": "https://cdn-images.dzcdn.net/images/artist/292708b68436468483de6c341189278e/1000x1000-000000-80-0-0.jpg", // Annural Khalid (deezer)
  "arijit-singh-and-shreya-ghoshal": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/44/Arijit_singh_in_2026.jpg/500px-Arijit_singh_in_2026.jpg", // Arijit Singh & Shreya Ghoshal (wikipedia-en)
  "arnob-chowdhury": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Arnob_2026_3_%2866914%29.jpg/500px-Arnob_2026_3_%2866914%29.jpg", // Arnob Chowdhury (wikipedia-en)
  "artcell": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Artcell_%284039852970%29.jpg/500px-Artcell_%284039852970%29.jpg", // Artcell (wikipedia-en)
  "avoidrafa": "https://cdn-images.dzcdn.net/images/artist/ee9b815c018a0b633c3284a38f3135d1/1000x1000-000000-80-0-0.jpg", // AvoidRafa (deezer)
  "ayub-bachchu": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/LRB_Ayub_Bachchu_%28cropped%29.jpg/500px-LRB_Ayub_Bachchu_%28cropped%29.jpg", // Ayub Bachchu (wikipedia-en)
  "bad-bunny": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg/500px-Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg", // Bad Bunny (wikipedia-en)
  "bangla-five": "https://cdn-images.dzcdn.net/images/artist/ff1814477deeea0f069d07e4c2ade5f5/1000x1000-000000-80-0-0.jpg", // Bangla Five (deezer)
  "bay-of-bengal": "https://cdn-images.dzcdn.net/images/artist/26471af021b33088df1b76333ae5b214/1000x1000-000000-80-0-0.jpg", // Bay Of Bengal (deezer)
  "chappell-roan": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/ChappellRoanRockES200825-198_%28cropped%29.jpg/500px-ChappellRoanRockES200825-198_%28cropped%29.jpg", // Chappell Roan (wikipedia-en)
  "chirkutt": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Chirkutt_Band.jpg/500px-Chirkutt_Band.jpg", // Chirkutt (wikipedia-en)
  "cryptic-fate": "https://upload.wikimedia.org/wikipedia/commons/c/c4/Cf_small.jpg", // Cryptic Fate (wikipedia-en)
  "dalchhut": "https://cdn-images.dzcdn.net/images/artist/ff2f7d6431d3fdbf691078035af90108/1000x1000-000000-80-0-0.jpg", // Dalchhut (deezer)
  "doechii": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/63/Doechii_performs_at_the_Grammy_Museum_%28Dec_2024%3B_3%29_%28cropped%29.png/500px-Doechii_performs_at_the_Grammy_Museum_%28Dec_2024%3B_3%29_%28cropped%29.png", // Doechii (wikipedia-en)
  "emon": "https://cdn-images.dzcdn.net/images/artist/616ec7aec75670e239770f2bda452261/1000x1000-000000-80-0-0.jpg", // Emon (deezer)
  "huntr-x": "https://cdn-images.dzcdn.net/images/artist/02cd2e0137770b59698988a0d6d87625/1000x1000-000000-80-0-0.jpg", // HUNTR/X (deezer)
  "hridoy-khan": "https://cdn-images.dzcdn.net/images/artist/9053905af6ec00df7826f28cf6938b9a/1000x1000-000000-80-0-0.jpg", // Hridoy Khan (deezer)
  "indalo": "https://cdn-images.dzcdn.net/images/artist/df72b613491c10386697cebec63a4c51/1000x1000-000000-80-0-0.jpg", // Indalo (deezer)
  "james": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/James_playing_stockholm.jpg/500px-James_playing_stockholm.jpg", // James (wikipedia-en)
  "jeet-gannguli": "https://upload.wikimedia.org/wikipedia/commons/2/28/Jeet_Gannguli_image.crop.jpg", // Jeet Gannguli (wikipedia-en)
  "jubin-nautiyal": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/Jubin_Nauityal_at_the_Good_Homes_Awards_2015.jpg/500px-Jubin_Nauityal_at_the_Good_Homes_Awards_2015.jpg", // Jubin Nautiyal (wikipedia-en)
  "justin-bieber": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/P20260719DT-1213_President_Donald_J._Trump_and_First_Lady_Melania_Trump_attend_the_FIFA_World_Cup_Final_%28cropped_2%29.jpg/500px-P20260719DT-1213_President_Donald_J._Trump_and_First_Lady_Melania_Trump_attend_the_FIFA_World_Cup_Final_%28cropped_2%29.jpg", // Justin Bieber (wikipedia-en)
  "kaifi-khalil": "https://cdn-images.dzcdn.net/images/artist/16070d1ec389eca55fa25795d313966d/1000x1000-000000-80-0-0.jpg", // Kaifi Khalil (deezer)
  "karnival": "https://cdn-images.dzcdn.net/images/artist/dbb3ef2cbdcdb09a1324fe93f1b1fd90/1000x1000-000000-80-0-0.jpg", // Karnival (deezer)
  "khalid": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Khalid_World_Pride_DC_03_%28cropped%29.jpg/500px-Khalid_World_Pride_DC_03_%28cropped%29.jpg", // Khalid (wikipedia-en)
  "lalon-band": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Band_Lalon.jpg/500px-Band_Lalon.jpg", // Lalon Band (wikipedia-en)
  "lola-young": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/LolaYoungKings170925_%2811_of_26%29_-_54793834792_%28cropped%29.jpg/500px-LolaYoungKings170925_%2811_of_26%29_-_54793834792_%28cropped%29.jpg", // Lola Young (wikipedia-en)
  "matthew-ifield": "https://cdn-images.dzcdn.net/images/artist/270bf3d4717a509746736ba1d8893373/1000x1000-000000-80-0-0.jpg", // Matthew Ifield (deezer)
  "mechanix": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Mechanix.jpg/500px-Mechanix.jpg", // Mechanix (wikipedia-en)
  "meghdol": "https://cdn-images.dzcdn.net/images/artist/fbd8a9a61aa6425373f335d2ece1c601/1000x1000-000000-80-0-0.jpg", // Meghdol (deezer)
  "meghdol-x-hawa": "https://cdn-images.dzcdn.net/images/artist/fbd8a9a61aa6425373f335d2ece1c601/1000x1000-000000-80-0-0.jpg", // Meghdol X Hawa (deezer)
  "miles": "https://upload.wikimedia.org/wikipedia/en/8/84/Miles_%28Bangladeshi_Rock_Band%29.jpg", // Miles (wikipedia-en)
  "nandita-and-ishaan": "https://cdn-images.dzcdn.net/images/artist/395e842cf758dc3b9d93264250893b7d/1000x1000-000000-80-0-0.jpg", // Nandita & Ishaan (deezer)
  "naseebo-lal-and-abida-parveen": "https://upload.wikimedia.org/wikipedia/commons/7/71/Naseebo_Lal_2017_%282%29.png", // Naseebo Lal & Abida Parveen (wikipedia-en)
  "nemesis": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Nemesis_Winter_Garden_2014.JPG/500px-Nemesis_Winter_Garden_2014.JPG", // Nemesis (wikipedia-en)
  "nishant-mukta": "https://cdn-images.dzcdn.net/images/artist/361a78626f765c86826f9f89c690ca6e/1000x1000-000000-80-0-0.jpg", // Nishant Mukta (deezer)
  "popeye": "https://cdn-images.dzcdn.net/images/artist/13117b2808bfcc2f6355215baaf2bfb7/1000x1000-000000-80-0-0.jpg", // Popeye (deezer)
  "powersurge": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/Powersurge_%284039954420%29.jpg/500px-Powersurge_%284039954420%29.jpg", // Powersurge (wikipedia-en)
  "pritom-hasan": "https://cdn-images.dzcdn.net/images/artist/83b1f5d5ccb90e10aafb3661a5689f5d/1000x1000-000000-80-0-0.jpg", // Pritom Hasan (deezer)
  "rito-riba": "https://cdn-images.dzcdn.net/images/artist/1505f257947bc85bf2ae63c0e1ea5e45/1000x1000-000000-80-0-0.jpg", // Rito Riba (deezer)
  "shaboozey": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Shaboozey_at_San_Diego_Comic_Con_2026.jpg/500px-Shaboozey_at_San_Diego_Comic_Con_2026.jpg", // Shaboozey (wikipedia-en)
  "shironamhin": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Group_photo_of_Shironamhin_band_members.jpg/500px-Group_photo_of_Shironamhin_band_members.jpg", // Shironamhin (wikipedia-en)
  "shohojia": "https://cdn-images.dzcdn.net/images/artist/236b0ba49fcc4c5407c6224cd2a71d93/1000x1000-000000-80-0-0.jpg", // Shohojia (deezer)
  "shunno": "https://upload.wikimedia.org/wikipedia/en/b/b0/Shunno.jpg", // Shunno (wikipedia-en)
  "talhah-yunus-and-talha-anjum": "https://cdn-images.dzcdn.net/images/artist/694f8ba09e5f44ece5552824788b66a9/1000x1000-000000-80-0-0.jpg", // Talhah Yunus & Talha Anjum (deezer)
  "taylor-swift": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Taylor_Swift_at_the_2023_MTV_Video_Music_Awards_%283%29.png/500px-Taylor_Swift_at_the_2023_MTV_Video_Music_Awards_%283%29.png", // Taylor Swift (wikipedia-en)
  "warfaze": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Warfaze_2023_Lineup.jpg/500px-Warfaze_2023_Lineup.jpg", // Warfaze (wikipedia-en)
  "sombr": "https://upload.wikimedia.org/wikipedia/commons/b/bb/Guests_at_the_2026_Met_Gala_184_%28cropped1%29.jpg", // sombr (wikipedia-en)
  "\u0985\u09a4\u09b2-\u099c\u09b2\u09c7\u09b0-\u0997\u09be\u09a8": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Joler_Gaan.jpg/500px-Joler_Gaan.jpg", // অতল জলের গান (wikipedia-en)
  // Still no real photo found anywhere (initials avatar; the runtime
  // auto-fetch retries every 30 days, admin can set one anytime):
  // Ashes, Aurthohin, Black, Encore, Feedback, Nancy, Renaissance,
  // Souls, Stentorian, Arbovirus, Idris/Arnob/Ripon, Jatishwar Lalon Band.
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
