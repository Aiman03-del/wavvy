import { NextResponse } from "next/server";
import { createHmac, randomUUID } from "crypto";
import { isAdmin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

/**
 * ImageKit signed-upload auth.
 * The browser uploads audio/cover files directly to ImageKit
 * (upload.imagekit.io) using a short-lived signature issued here after
 * checking the admin session. The private key never leaves the server.
 * Metadata JSON stays in Vercel Blob (meta/*.json).
 */
export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  }
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;
  if (!publicKey || !privateKey || !urlEndpoint) {
    return NextResponse.json(
      { error: "ImageKit is not configured on the server." },
      { status: 500 }
    );
  }
  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 30 * 60;
  const signature = createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");
  return NextResponse.json({ token, expire, signature, publicKey, urlEndpoint });
}
