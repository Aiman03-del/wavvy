import { makeIconPng, ASSET_HEADERS } from "@/lib/server/assets";

export const dynamic = "force-static";

export function GET() {
  return new Response(new Uint8Array(makeIconPng(180)), {
    headers: { "Content-Type": "image/png", ...ASSET_HEADERS },
  });
}
