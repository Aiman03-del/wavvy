/**
 * Canonical artist identity.
 *
 * The same singer must always land on ONE profile, however the song was
 * added: "Arijit Singh", "ARIJIT SINGH - Topic", "ArijitSinghVEVO",
 * "অরিজিৎ সিং", "Arijit Singh Official" … are all the same artist.
 * Channel names are often labels ("Eagle Music", "T-Series"), so the
 * artist is also read from the video title / the agent's search query.
 */

/** Known spelling / script variants -> one canonical display name. */
const ALIASES: Record<string, string> = {
  // Bangla script + common misspellings
  "অরিজিৎ সিং": "Arijit Singh",
  "অরিজিত সিং": "Arijit Singh",
  "arijit sing": "Arijit Singh",
  "arijitsingh": "Arijit Singh",
  "আরমান আলিফ": "Arman Alif",
  "ইমরান মাহমুদুল": "Imran Mahmudul",
  "প্রীতম হাসান": "Pritom Hasan",
  "হাবিব ওয়াহিদ": "Habib Wahid",
  "তাহসান": "Tahsan Khan",
  "tahsan": "Tahsan Khan",
  "মিনার রহমান": "Minar Rahman",
  "কণা": "Kona",
  "দিলশাদ নাহার কণা": "Kona",
  "dilshad nahar kona": "Kona",
  "অঙ্কিতা": "Ankita",
  "শ্রেয়া ঘোষাল": "Shreya Ghoshal",
  "সোনু নিগম": "Sonu Nigam",
  "আতিফ আসলাম": "Atif Aslam",
  "রাহাত ফতেহ আলী খান": "Rahat Fateh Ali Khan",
  "neha kakkar": "Neha Kakkar",
  "badshah": "Badshah",
  "rose": "ROSÉ",
  "rosé": "ROSÉ",
  "rose and bruno mars": "ROSÉ & Bruno Mars",
  "rosé and bruno mars": "ROSÉ & Bruno Mars",
  "lady gaga bruno mars": "Lady Gaga & Bruno Mars",
};

/** Words that are channel decoration, never part of a singer's name. */
const SUFFIX_WORDS = new Set([
  "official", "vevo", "topic", "music", "channel", "records", "record",
  "entertainment", "officialchannel", "officialmusic", "hd", "4k",
]);

/** Channels that are labels/platforms, not the performing artist. */
const LABEL_CHANNELS = [
  "eagle music", "t series", "tseries", "saregama", "zee music", "zee",
  "sony music", "sony", "universal music", "warner music", "speed records",
  "desi music factory", "play dmf", "svf", "alpha i", "chorki",
  "g series", "cd choice", "laser vision", "soundtek", "sangeeta",
  "agniveena", "dhruba music station", "bangla song", "music station",
  "tips official", "venus", "yrf", "eros now", "gaana", "wynk",
  "hungama", "jio saavn", "spotify", "apple music", "amazon music",
  "dharmatic", "netflix", "prime video", "hoichoi", "bongo",
];

/** Seeded songs whose real singer is not reliably in the title/channel. */
const TITLE_OVERRIDES: [RegExp, string][] = [
  [/dushtu kokil/i, "Kona & Akassh"],
  [/laage ura dhura/i, "Pritom Hasan"],
  [/dilruba dilnasheen/i, "Rito Riba"],
];

const stripAccents = (s: string) =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Lowercase, punctuation-free form used only for matching. */
export function artistKey(raw: string): string {
  let s = stripAccents((raw || "").toLowerCase())
    .replace(/&/g, " and ")
    .replace(/\b(feat|ft|featuring)\b.*$/i, "")
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, " ")
    .trim();
  // "arijitsinghvevo" / "ed sheeran vevo" style channel names
  s = s.replace(/vevo$/g, "").trim();
  const words = s.split(/\s+/).filter((w) => w && !SUFFIX_WORDS.has(w));
  s = words.join(" ");
  const alias = ALIASES[s] || ALIASES[(raw || "").trim().toLowerCase()];
  return alias ? stripAccents(alias.toLowerCase()).replace(/[^a-z0-9]+/g, " ").trim() : s;
}

const titleCase = (s: string) =>
  s.replace(/\S+/g, (w) =>
    /^[A-Z]{2,4}$/.test(w) && !/^(DJ|MC|RK|AR|KK)$/.test(w)
      ? w.charAt(0) + w.slice(1).toLowerCase()
      : w.charAt(0).toUpperCase() + w.slice(1)
  );

/** Clean one raw name into a display name (decoration removed). */
export function cleanArtistName(raw: string): string {
  const original = (raw || "").trim();
  if (!original) return "";
  // A collaboration credit must keep every singer — an alias for just the
  // first name ("Tahsan feat. X") must not swallow the rest.
  const isCollab = /&|,|\b(?:feat\.?|ft\.?|featuring|and)\b|\sx\s/i.test(original);
  const alias = isCollab
    ? ALIASES[original.toLowerCase()]
    : ALIASES[original.toLowerCase()] || ALIASES[artistKey(original)];
  if (alias) return alias;

  let s = original
    .replace(/\s+and\s+\d+\s+more\s*$/i, "")
    .replace(/\s*[-–—]\s*topic\s*$/i, "")
    .replace(/vevo\s*$/i, "")
    // Keep the featured singer in the credit ("X feat. Y") — splitArtists
    // gives each singer their own profile; only normalize the marker.
    .replace(/\(\s*(?:feat|ft|featuring)\.?\s+/i, "feat. ")
    .replace(/\b(?:feat|ft|featuring)\.?\s+/i, "feat. ")
    .replace(/\((official|music|audio|video)[^)]*\)/gi, "")
    .replace(/[)\s]+$/g, "")
    .trim();
  // Drop trailing decoration words: "Arijit Singh Official", "X Music"
  // (but keep them when they are the whole name, e.g. "Coke Studio Bangla").
  const words = s.split(/\s+/);
  while (
    words.length > 2 &&
    SUFFIX_WORDS.has(words[words.length - 1].toLowerCase().replace(/[^a-z]/g, ""))
  ) {
    words.pop();
  }
  s = words.join(" ").replace(/[|•·\-–—,\s]+$/g, "").trim();
  const alias2 = isCollab
    ? ALIASES[s.toLowerCase()]
    : ALIASES[s.toLowerCase()] || ALIASES[artistKey(s)];
  if (alias2) return alias2;
  // ALL-CAPS / uneven channel names ("IMRAN MAHMUDUL", "Imran mahmudul")
  // become normal case.
  if (/^[A-Za-z\u00C0-\u00FF' .-]+$/.test(s) && (s === s.toUpperCase() || /\s[a-z]/.test(s)))
    s = titleCase(s.toLowerCase());
  return s.replace(/\bFeat\.\s/g, "feat. ");
}

export const isLabelName = (name: string) => {
  const key = ` ${artistKey(name)} `;
  return LABEL_CHANNELS.some((l) => key.includes(` ${l} `) || key.trim() === l);
};
const isLabelChannel = isLabelName;

/** Artist candidates hidden in a video title. */
function titleCandidates(title: string): string[] {
  const t = (title || "").trim();
  const feat: string[] = [];
  const segments: string[] = [];
  const dash: string[] = [];
  // "Song (feat. Artist)" / "Song ft. Artist" — strongest signal.
  const f = t.match(/\b(?:feat\.?|ft\.?|featuring)\s+([^|()\-–—]{2,40})/i);
  if (f) feat.push(f[1]);
  // "Song | Artist | …" segments.
  for (const seg of t.split("|").slice(1)) {
    const x = seg.trim();
    if (
      x &&
      x.length <= 40 &&
      !/official|audio|video|song|lyrics|season|episode|hd|4k|bangla song|movie|film|ost/i.test(x)
    ) {
      segments.push(x);
    }
  }
  // "Song - Artist" trailing segment, then "Artist - Song" leading segment.
  const tail = t.match(/\s[-–—]\s([^-–—|()]{2,40})\s*$/);
  if (tail) dash.push(tail[1]);
  const head = t.match(/^(.{2,60}?)\s[-–—]\s/);
  if (head) dash.push(head[1]);
  return [...feat, ...segments, ...dash];
}

/**
 * Pick the one canonical artist for a song.
 * Priority: a candidate the user/agent actually searched for, then the
 * title artist when the channel is a label, then the cleaned channel.
 */
export function canonicalArtist(opts: {
  artist?: string;
  channel?: string;
  title?: string;
  query?: string;
}): string {
  if (!opts.artist?.trim()) {
    for (const [re, name] of TITLE_OVERRIDES) {
      if (re.test(opts.title || "")) return name;
    }
  }
  const queryKey = ` ${artistKey(opts.query || "")} `;
  const candidates = [
    ...titleCandidates(opts.title || ""),
    opts.artist || "",
    opts.channel || "",
  ]
    .map(cleanArtistName)
    .filter(Boolean);

  // 1) Candidate named in the search query ("Oporadhi Arman Alif").
  const inQuery = candidates
    .filter((c) => !isLabelName(c))
    .filter((c) => {
      const k = artistKey(c);
      // Require a full name in the query — a single word is usually the
      // film/album in the title ("Dushtu Kokil | Toofan | …"), not a singer.
      return (
        k.length >= 3 &&
        queryKey.includes(` ${k} `) &&
        (k.includes(" ") || Boolean(ALIASES[c.toLowerCase()]))
      );
    })
    .sort((a, b) => queryKey.lastIndexOf(` ${artistKey(b)} `) - queryKey.lastIndexOf(` ${artistKey(a)} `));
  if (inQuery.length) return inQuery[0];

  // 2) Explicit artist (admin upload/edit) wins — unless it is a label.
  if (opts.artist?.trim() && !isLabelName(opts.artist))
    return cleanArtistName(opts.artist);

  // 3) Label channel -> artist comes from the title.
  if (opts.channel && isLabelChannel(opts.channel)) {
    const fromTitle = titleCandidates(opts.title || "")
      .map(cleanArtistName)
      .filter((c) => c && !isLabelChannel(c));
    if (fromTitle.length) return fromTitle[0];
  }

  // 4) Title artist that matches the channel ("Ed Sheeran - Shape of You"
  //    on "Ed Sheeran") — same person either way; prefer the title form.
  const channelClean = cleanArtistName(opts.channel || "");
  const titleArtist = candidates[0];
  if (
    titleArtist &&
    channelClean &&
    artistKey(titleArtist) === artistKey(channelClean)
  ) {
    return titleArtist;
  }
  // Never surface a label/channel as the artist.
  if (channelClean && !isLabelName(channelClean)) return channelClean;
  if (titleArtist && !isLabelName(titleArtist)) return titleArtist;
  const anyCandidate = candidates.find((c) => !isLabelName(c));
  return anyCandidate || "Unknown Artist";
}

/** Slug for the canonical profile URL — same singer, same slug. */
export function artistSlug(name: string): string {
  return artistKey(name).replace(/\s+/g, "-") || "artist";
}

/**
 * Act names that contain a separator but are ONE artist, never split.
 * (Keys are artistKey() forms: "&" already became "and", commas dropped.)
 */
const PROTECTED_ACTS = new Set([
  "earth wind and fire",
  "simon and garfunkel",
  "hall and oates",
  "coke studio bangla",
]);

/**
 * Split a song credit into the individual singers.
 *
 * "Arijit Singh & Shreya Ghoshal" is not a third artist — it is Arijit
 * Singh and Shreya Ghoshal, and the song belongs on BOTH profiles.
 * The credit string itself stays as the display name on the song;
 * profiles, counts, follows and recommendations use this split.
 */
export function splitArtists(credit: string): string[] {
  const raw = (credit || "").trim();
  if (!raw) return [];
  if (PROTECTED_ACTS.has(artistKey(raw))) return [cleanArtistName(raw)];
  const rawParts = raw
    .replace(/\(\s*(?:feat|ft|featuring)\.?\s+/gi, " & ")
    .replace(/\b(?:feat|ft|featuring)\.?\s+/gi, " & ")
    .split(/\s*(?:&|,|\+|\bvs\.?\b|\band\b|\sx\s)\s*/i)
    .map((p) => p.replace(/[()]+/g, " ").trim())
    .filter(Boolean);
  // "Florence and the Machine" is one act — a part starting with "the"
  // belongs to the name before it, it is not a second singer.
  const merged: string[] = [];
  for (const p of rawParts) {
    if (/^the\s/i.test(p) && merged.length) merged[merged.length - 1] += ` and ${p}`;
    else merged.push(p);
  }
  const parts = merged
    .map((p) => cleanArtistName(p))
    .filter((p) => p && !isLabelName(p));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const slug = artistSlug(p);
    if (!seen.has(slug)) {
      seen.add(slug);
      out.push(p);
    }
  }
  return out.length ? out : [cleanArtistName(raw) || "Unknown Artist"];
}

/** Slugs of every singer on a credit — for profile/follow matching. */
export function artistSlugs(credit: string): string[] {
  return splitArtists(credit).map(artistSlug);
}

/** First singer on a credit — the profile a song's artist link opens. */
export function primaryArtist(credit: string): string {
  return splitArtists(credit)[0] || "Unknown Artist";
}
