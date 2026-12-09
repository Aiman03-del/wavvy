import { NextResponse } from "next/server";
import { parseYouTubeId } from "@/lib/agent";
import { searchYouTube, videoFromLink } from "@/lib/server/youtube";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const { query } = (await req.json().catch(() => ({}))) as { query?: string };
  const q = (query || "").trim().slice(0, 200);
  if (!q) return NextResponse.json({ error: "Type a song name first." }, { status: 400 });

  const videoId = parseYouTubeId(q);
  if (videoId && (q.includes("youtu") || q.length === 11)) {
    try {
      const result = await videoFromLink(videoId);
      return NextResponse.json({ results: [result], source: "youtube-link" });
    } catch {
      return NextResponse.json(
        { error: "That YouTube link could not be read. Check the link and try again." },
        { status: 422 }
      );
    }
  }

  try {
    const { results, source } = await searchYouTube(q);
    return NextResponse.json({ results, source });
  } catch {
    return NextResponse.json(
      {
        error:
          "Song search is unavailable right now. Paste a YouTube link instead and I will play it here.",
      },
      { status: 502 }
    );
  }
}
