import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findPlaylist } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const playlist = await findPlaylist(id).catch(() => null);
  if (!playlist) notFound();
  const title = `${playlist.name} — playlist on Wavvy`;
  const description = `Listen to the "${playlist.name}" playlist (${playlist.songIds.length} songs) free on Wavvy.`;
  const url = `${SITE_URL}/playlist/${playlist.id}`;
  const image = `${SITE_URL}/icon-512.png`;
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Wavvy", type: "music.playlist", images: [{ url: image, width: 512, height: 512, alt: playlist.name }] },
    twitter: { card: "summary", title, description, images: [image] } };
}

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Real 404 for unknown/deleted playlists instead of a soft-404 page.
  // Playlists are shareable by id, so existence here matches the page API.
  const playlist = await findPlaylist(id).catch(() => null);
  if (!playlist) notFound();
  return children;
}
