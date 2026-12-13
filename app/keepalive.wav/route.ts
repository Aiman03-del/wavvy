import { makeKeepaliveWav, ASSET_HEADERS } from "@/lib/server/assets";

export const dynamic = "force-static";

export function GET() {
  return new Response(new Uint8Array(makeKeepaliveWav()), {
    headers: { "Content-Type": "audio/wav", ...ASSET_HEADERS },
  });
}
