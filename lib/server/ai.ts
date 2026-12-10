/**
 * Real-AI song classification via Groq (server-only).
 *
 * Decides song vs not-song, extracts the REAL performing artist (never a
 * label/channel like Saregama or T-Series), the mood, and a clean title.
 * Any failure — no GROQ_API_KEY, timeout, bad JSON — returns null and the
 * caller falls back to the rule-based judge in lib/agent.ts.
 *
 * Both models are reasoning models: with a small max_tokens they can burn
 * the whole budget thinking and return empty/truncated content, so the
 * budget is generous and reasoning effort is kept low/hidden. Failures are
 * logged server-side (status + error message, never the key) so a bad key
 * or model error is visible in the Vercel runtime logs instead of silently
 * falling back.
 */

import { splitArtists } from "@/lib/artistName";

export type AiVerdict = {
  isSong: boolean;
  artist: string;
  mood: string;
  cleanTitle: string;
  reason: string;
};

// Free Groq chat models as of Dec 2026 (qwen/qwen3-32b is retired).
const MODELS: { id: string; extra: Record<string, unknown> }[] = [
  // gpt-oss accepts reasoning_effort low|medium|high.
  { id: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" } },
  { id: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  // qwen3 accepts reasoning_format hidden|raw|parsed; hidden keeps the
  // <think> block out of the returned content.
  { id: "qwen/qwen3.8-27b", extra: { reasoning_format: "hidden" } },
];
const MOODS = ["Chill", "Happy", "Sad", "Party", "Focus"];

/** Extract the first balanced {...} JSON object from model text. */
function extractJson(text: string): Record<string, unknown> | null {
  if (!text) return null;
  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```(?:json)?/gi, "")
    .trim();
  // Fast path: whole reply is JSON (response_format json_object).
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
  } catch {
    // fall through to balanced-brace scan
  }
  for (let start = cleaned.indexOf("{"); start !== -1; start = cleaned.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            const parsed = JSON.parse(cleaned.slice(start, i + 1)) as unknown;
            if (parsed && typeof parsed === "object")
              return parsed as Record<string, unknown>;
          } catch {
            break; // try next opening brace
          }
        }
      }
    }
  }
  return null;
}

export async function classifyWithAi(input: {
  title: string;
  channel?: string;
  query?: string;
  duration?: number;
}): Promise<AiVerdict | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    console.error("[wavvy-ai] GROQ_API_KEY is not set; using rule fallback");
    return null;
  }

  const prompt = [
    "You classify YouTube videos for a music app. Reply with ONLY a JSON object, no other text:",
    '{"isSong": boolean, "artist": string, "mood": "Chill"|"Happy"|"Sad"|"Party"|"Focus", "cleanTitle": string, "reason": string}',
    "Rules:",
    "- isSong: true only for an actual song/music track. Podcasts, gameplay, news, trailers, vlogs, tutorials, compilations, live streams = false.",
    "- artist: the REAL performing singer/band. NEVER a label or channel name (Saregama, T-Series, Zee Music, Sony Music, SVF, Chorki, Alpha-i, Eagle Music are labels, not artists). Extract the singer from the title or the search query. Coke Studio is a collective and may stay as artist.",
    "- artist (duets/collaborations): list EVERY singer, joined with \" & \" — e.g. \"Arijit Singh & Shreya Ghoshal\". Never return only the first singer of a duet, and include featured singers the same way. Each name is a separate artist profile in the app.",
    "- cleanTitle: song name only, without (Official Video), label names, or cast lists.",
    "- reason: one short sentence.",
    "",
    `Video title: ${input.title}`,
    `Channel: ${input.channel || "(unknown)"}`,
    `User searched: ${input.query || "(nothing)"}`,
    `Duration seconds: ${input.duration ?? "(unknown)"}`,
  ].join("\n");

  for (const { id: model, extra } of MODELS) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          // Reasoning models: 300 was small enough to truncate before the
          // JSON. 2000 leaves room to think briefly and still answer.
          max_tokens: 2000,
          response_format: { type: "json_object" },
          ...extra,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        const errText = (await res.text().catch(() => "")).slice(0, 500);
        console.error(
          `[wavvy-ai] Groq model=${model} status=${res.status} error=${errText}`
        );
        continue;
      }
      const data = (await res.json()) as {
        choices?: {
          message?: { content?: string };
          finish_reason?: string;
        }[];
      };
      const choice = data.choices?.[0];
      const text = choice?.message?.content || "";
      const parsed = extractJson(text) as Partial<AiVerdict> | null;
      if (!parsed || typeof parsed.isSong !== "boolean") {
        console.error(
          `[wavvy-ai] Groq model=${model} unparseable reply finish_reason=${choice?.finish_reason ?? "?"} content_length=${text.length} content_preview=${JSON.stringify(text.slice(0, 300))}`
        );
        continue;
      }
      console.log(
        `[wavvy-ai] Groq model=${model} ok isSong=${parsed.isSong} artist=${JSON.stringify(parsed.artist ?? "")}`
      );
      return {
        isSong: parsed.isSong,
        // Normalize any duet credit ("X, Y" / "X feat. Y") to "X & Y" so
        // each singer gets their own profile — never a combined page.
        artist:
          typeof parsed.artist === "string" && parsed.artist.trim()
            ? splitArtists(parsed.artist.trim().slice(0, 120)).join(" & ")
            : "",
        mood: MOODS.includes(parsed.mood || "") ? (parsed.mood as string) : "Chill",
        cleanTitle:
          typeof parsed.cleanTitle === "string" && parsed.cleanTitle.trim()
            ? parsed.cleanTitle.trim().slice(0, 200)
            : input.title,
        reason:
          typeof parsed.reason === "string" && parsed.reason.trim()
            ? parsed.reason.trim().slice(0, 200)
            : parsed.isSong
              ? "AI recognised this as a song."
              : "AI recognised this is not a song.",
      };
    } catch (err) {
      console.error(
        `[wavvy-ai] Groq model=${model} request failed: ${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`
      );
      // try next model, then fall back to rules
    }
  }
  console.error("[wavvy-ai] all Groq models failed; using rule fallback");
  return null;
}
