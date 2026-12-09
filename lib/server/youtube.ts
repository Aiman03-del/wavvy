import type { VideoResult } from "@/lib/agent";

/**
 * Keyless YouTube search via public Invidious / Piped instances,
 * tried in order until one answers. Playback is always the official
 * YouTube embed — nothing is downloaded.
 */

const INVIDIOUS = [
  "https://invidious.f5.si",
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://invidious.privacyredirect.com",
  "https://yt.artemislena.eu",
  "https://invidious.0011.lt",
  "https://inv.tux.pizza",
  "https://invidious.reallyaweso.me",
  "https://invidious.privacydevel.com",
  "https://iv.datura.network",
];

const PIPED = [
  "https://api.piped.private.coffee",
  "https://pipedapi.ducks.party",
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
  "https://pipedapi-libre.kavin.rocks",
  "https://api.piped.yt",
  "https://pipedapi.r4fo.com",
  "https://piped-api.garudalinux.org",
  "https://watchapi.whatever.social",
  "https://pipedapi.privacy.com.de",
];

async function fetchJson(url: string, ms = 7000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Wavvy/1.0 (+https://wavvy-new.vercel.app)" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

async function searchInvidious(base: string, q: string): Promise<VideoResult[]> {
  const data = (await fetchJson(
    `${base}/api/v1/search?q=${encodeURIComponent(q)}&type=video`
  )) as Array<Record<string, unknown>>;
  if (!Array.isArray(data)) throw new Error("bad response");
  return data
    .filter((v) => v.type === "video" && typeof v.videoId === "string")
    .slice(0, 8)
    .map((v) => ({
      videoId: v.videoId as string,
      title: String(v.title || ""),
      channel: String(v.author || ""),
      thumbnail: thumb(v.videoId as string),
      duration: typeof v.lengthSeconds === "number" ? v.lengthSeconds : undefined,
      live: v.liveNow === true,
    }));
}

async function searchPiped(base: string, q: string): Promise<VideoResult[]> {
  const data = (await fetchJson(
    `${base}/search?q=${encodeURIComponent(q)}&filter=videos`
  )) as { items?: Array<Record<string, unknown>> };
  if (!data.items?.length) throw new Error("empty");
  return data.items
    .map((v): VideoResult | null => {
      const m = String(v.url || "").match(/[?&]v=([A-Za-z0-9_-]{11})/);
      return m
        ? {
            videoId: m[1],
            title: String(v.title || ""),
            channel: String(v.uploaderName || ""),
            thumbnail: thumb(m[1]),
            duration: typeof v.duration === "number" && v.duration > 0 ? v.duration : undefined,
            live: v.duration === -1,
          }
        : null;
    })
    .filter((v): v is VideoResult => !!v)
    .slice(0, 8);
}

/** Last-resort fallback: parse video ids/titles from YouTube's own
 *  search results page (metadata only; playback stays the embed). */
async function searchYouTubePage(q: string): Promise<VideoResult[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`,
      {
        signal: ctrl.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Cookie: "CONSENT=YES+1; SOCS=CAI",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const out: VideoResult[] = [];
    const seen = new Set<string>();
    // Each result block: "videoId":"...","thumbnail":...,"title":{"runs":[{"text":"..."}]
    const re =
      /"videoId":"([A-Za-z0-9_-]{11})"[\s\S]{0,600}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"\}[\s\S]{0,1200}?"(?:ownerText|shortBylineText)":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) && out.length < 8) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      const unesc = (s: string) => {
        try { return JSON.parse(`"${s}"`) as string; } catch { return s; }
      };
      out.push({
        videoId: m[1],
        title: unesc(m[2]),
        channel: unesc(m[3]),
        thumbnail: thumb(m[1]),
        live: false,
      });
    }
    if (!out.length) throw new Error("no-results-parsed");
    return out;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchYouTube(
  q: string
): Promise<{ results: VideoResult[]; source: string }> {
  // Race every instance in parallel: sequential tries meant one hanging
  // instance (7s timeout each) made search feel broken. First non-empty
  // answer wins; dead instances cost nothing.
  const attempts: Array<Promise<{ results: VideoResult[]; source: string }>> = [
    ...INVIDIOUS.map((b) =>
      searchInvidious(b, q).then((results) => {
        if (!results.length) throw new Error("empty");
        return { results, source: new URL(b).hostname };
      })
    ),
    ...PIPED.map((b) =>
      searchPiped(b, q).then((results) => {
        if (!results.length) throw new Error("empty");
        return { results, source: new URL(b).hostname };
      })
    ),
  ];
  try {
    return await Promise.any(attempts);
  } catch {
    // All instances failed — one retry round, then the page fallback.
    try {
      return await Promise.any([
        ...INVIDIOUS.slice(0, 5).map((b) =>
          searchInvidious(b, q).then((results) => {
            if (!results.length) throw new Error("empty");
            return { results, source: new URL(b).hostname };
          })
        ),
        ...PIPED.slice(0, 4).map((b) =>
          searchPiped(b, q).then((results) => {
            if (!results.length) throw new Error("empty");
            return { results, source: new URL(b).hostname };
          })
        ),
      ]);
    } catch {
      const results = await searchYouTubePage(q);
      return { results, source: "youtube.com" };
    }
  }
}

/** Metadata for a pasted YouTube link via oEmbed (+ duration if an instance answers). */
export async function videoFromLink(videoId: string): Promise<VideoResult> {
  const watch = `https://www.youtube.com/watch?v=${videoId}`;
  const meta = (await fetchJson(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(watch)}&format=json`
  )) as { title?: string; author_name?: string; thumbnail_url?: string };
  if (!meta.title) throw new Error("not-found");

  let duration: number | undefined;
  let live = false;
  for (const base of INVIDIOUS) {
    try {
      const d = (await fetchJson(`${base}/api/v1/videos/${videoId}`, 5000)) as {
        lengthSeconds?: number;
        liveNow?: boolean;
      };
      if (typeof d.lengthSeconds === "number") {
        duration = d.lengthSeconds;
        live = d.liveNow === true;
        break;
      }
    } catch {}
  }

  return {
    videoId,
    title: meta.title,
    channel: meta.author_name || "",
    thumbnail: (meta.thumbnail_url || thumb(videoId)).replace(/\/(?:maxresdefault|sddefault|hqdefault)\.jpg/, "/mqdefault.jpg"),
    duration,
    live,
  };
}
