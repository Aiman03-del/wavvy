import { after, NextResponse } from "next/server";
import { judgeSong, type SongRequest, type VideoResult } from "@/lib/agent";
import { isAdmin } from "@/lib/server/auth";
import { readJson, readTracks, writeJson } from "@/lib/server/store";
import { duplicateResponse, findDuplicate } from "@/lib/server/duplicate";
import { canonicalArtist, cleanArtistName, isLabelName } from "@/lib/artistName";
import { classifyWithAi } from "@/lib/server/ai";
import { getCurrentUser } from "@/lib/server/users";
import { ensureArtistPhoto } from "@/lib/server/artistPhotoFetch";

export const dynamic = "force-dynamic";

const PATH = "meta/requests.json";
const unauthorized = () =>
  NextResponse.json({ error: "Admin login required." }, { status: 401 });

export async function GET() {
  const all = await readJson<SongRequest[]>(PATH, []).catch(() => []);
  // Backfill canonical artist on older rows so duplicate singer profiles
  // (label channel vs "- Topic" vs Bangla spelling) merge into one.
  // In-memory only: writing back here can overwrite a newer list when
  // Blob reads are briefly stale, losing just-added songs.
  for (const r of all) {
    if (r.artistManual && r.artist) continue;
    // Preserve a stored real artist (AI-extracted or previously fixed):
    // recomputing from the cleaned title + label channel would lose it
    // (e.g. "Tum Hi Ho" / T-Series -> film name or Unknown Artist).
    // Only canonicalise its spelling so duplicate profiles still merge.
    const artist =
      r.artist && !isLabelName(r.artist) && r.artist !== "Unknown Artist"
        ? cleanArtistName(r.artist)
        : canonicalArtist({ channel: r.channel, title: r.title, query: r.query });
    if (r.artist !== artist) r.artist = artist;
  }
  if (await isAdmin()) return NextResponse.json({ requests: all, admin: true });
  return NextResponse.json({
    // Public: "Added by {name}" only — never expose adder id/email.
    requests: all
      .filter((r) => r.status === "approved")
      .map((r) => ({ ...r, addedBy: r.addedBy ? { id: "", name: r.addedBy.name } : undefined })),
    admin: false,
  });
}

export async function POST(req: Request) {
  // Listening/searching is free for everyone; adding a song needs an
  // account (admin exempt).
  const adder = await getCurrentUser().catch(() => null);
  const admin = await isAdmin();
  if (!admin && !adder) {
    return NextResponse.json(
      { error: "Log in to request a song.", loginRequired: true },
      { status: 401 }
    );
  }
  const body = (await req.json().catch(() => null)) as
    | (VideoResult & { query?: string; source?: "search" | "link"; mood?: string; lyrics?: string })
    | null;
  if (!body?.videoId || !/^[A-Za-z0-9_-]{11}$/.test(body.videoId) || !body.title) {
    return NextResponse.json({ error: "Invalid song request." }, { status: 400 });
  }
  const [all, tracks] = await Promise.all([
    readJson<SongRequest[]>(PATH, []),
    readTracks().catch(() => []),
  ]);
  // Duplicate guard: same song can never be added twice (videoId, or
  // normalized title+artist). Checked before AI so duplicates are
  // blocked fast, and again after AI with the cleaned title/artist.
  const estimatedArtist = canonicalArtist({
    channel: body.channel,
    title: body.title,
    query: body.query,
  });
  const dupBefore = findDuplicate(
    { videoId: body.videoId, title: body.title, artist: estimatedArtist },
    all,
    tracks
  );
  if (dupBefore) {
    return duplicateResponse(
      dupBefore,
      all.find((r) => r.id === dupBefore.id)
    );
  }

  // Real AI first (Groq); rule-based judge is the fallback.
  const ai = await classifyWithAi({
    title: body.title,
    channel: body.channel,
    query: body.query,
    duration: body.duration,
  });
  const verdict = ai
    ? {
        status: ai.isSong ? ("approved" as const) : ("rejected" as const),
        reason: ai.reason,
      }
    : judgeSong(body);
  const aiArtist =
    ai?.artist && !isLabelName(ai.artist)
      ? canonicalArtist({ artist: ai.artist, title: body.title })
      : undefined;
  const request: SongRequest = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    query: (body.query || "").slice(0, 200),
    source: body.source === "link" ? "link" : "search",
    videoId: body.videoId,
    title: (ai?.cleanTitle || body.title).slice(0, 200),
    channel: (body.channel || "").slice(0, 120),
    artist:
      aiArtist ||
      canonicalArtist({
        channel: body.channel,
        title: body.title,
        query: body.query,
      }),
    thumbnail: body.thumbnail || `https://i.ytimg.com/vi/${body.videoId}/mqdefault.jpg`,
    duration: body.duration,
    live: body.live,
    status: verdict.status,
    reason: verdict.reason,
    mood: (body.mood || "").slice(0, 30) || ai?.mood || undefined,
    lyrics: (body.lyrics || "").slice(0, 4000) || undefined,
    createdAt: Date.now(),
    addedBy: adder
      ? { id: adder.id, name: adder.name, email: adder.email }
      : { id: "admin", name: "Admin" },
  };
  const dupAfter = findDuplicate(
    { videoId: request.videoId, title: request.title, artist: request.artist || "" },
    all,
    tracks
  );
  if (dupAfter) {
    return duplicateResponse(dupAfter, all.find((r) => r.id === dupAfter.id));
  }
  all.unshift(request);
  await writeJson(PATH, all.slice(0, 500));
  // New artist profile? Fetch their real portrait in the background.
  if (request.status === "approved" && request.artist)
    after(() => ensureArtistPhoto(request.artist!));
  return NextResponse.json({ request }, { status: 201 });
}

/** Admin override: approve/reject a request manually. */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as
    | {
        id?: string;
        status?: "approved" | "rejected";
        mood?: string;
        lyrics?: string;
        title?: string;
        artist?: string;
        thumbnail?: string;
      }
    | null;
  if (!body?.id) {
    return NextResponse.json({ error: "Id is required." }, { status: 400 });
  }
  const all = await readJson<SongRequest[]>(PATH, []);
  const item = all.find((r) => r.id === body.id);
  if (!item) return NextResponse.json({ error: "Request not found." }, { status: 404 });
  if (body.status === "approved" && item.status !== "approved") {
    // Approving must not create a duplicate of a song already in Wavvy.
    const tracks = await readTracks().catch(() => []);
    const dup = findDuplicate(
      {
        videoId: item.videoId,
        title: (body.title || item.title).trim(),
        artist: body.artist?.trim() || item.artist || "",
      },
      all,
      tracks,
      item.id
    );
    if (dup) return duplicateResponse(dup, all.find((r) => r.id === dup.id));
  }
  if (body.status === "approved" || body.status === "rejected") {
    item.status = body.status;
    item.reason = `Manually ${body.status} by admin.`;
  }
  if (typeof body.title === "string" && body.title.trim())
    item.title = body.title.trim().slice(0, 200);
  if (typeof body.artist === "string" && body.artist.trim()) {
    // Canonicalised so renaming to an existing singer merges profiles.
    item.artist = canonicalArtist({ artist: body.artist, title: item.title });
    item.artistManual = true;
  }
  if (typeof body.thumbnail === "string" && body.thumbnail.trim()) {
    try {
      new URL(body.thumbnail.trim());
      item.thumbnail = body.thumbnail.trim().slice(0, 500);
    } catch {
      return NextResponse.json({ error: "Invalid thumbnail URL." }, { status: 400 });
    }
  }
  if (typeof body.mood === "string") item.mood = body.mood.slice(0, 30) || undefined;
  if (typeof body.lyrics === "string") item.lyrics = body.lyrics.slice(0, 20000) || undefined;
  await writeJson(PATH, all);
  if (item.status === "approved" && item.artist)
    after(() => ensureArtistPhoto(item.artist!));
  return NextResponse.json({ request: item });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const all = await readJson<SongRequest[]>(PATH, []);
  await writeJson(PATH, all.filter((r) => r.id !== id));
  return NextResponse.json({ ok: true });
}
