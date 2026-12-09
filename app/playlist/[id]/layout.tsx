import type { Metadata } from "next";
import { findPlaylist } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const playlist = await findPlaylist(id).catch(() => null);
  if (!playlist) return { title: "Playlist | Wavvy" };
  const title = `${playlist.name} — playlist on Wavvy`;
  const description = `Listen to the "${playlist.name}" playlist (${playlist.songIds.length} songs) free on Wavvy.`;
  const url = `${SITE_URL}/playlist/${playlist.id}`;
  const image = `${SITE_URL}/icon-512.png`;
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Wavvy", type: "music.playlist", images: [{ url: image, width: 512, height: 512, alt: playlist.name }] },
    twitter: { card: "summary", title, description, images: [image] } };
}
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
