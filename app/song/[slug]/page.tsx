import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findSong } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/seo";
import SongShareClient from "@/components/SongShareClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const song = await findSong(slug);
  if (!song) return { title: "Song not found | Wavvy" };
  const title = `${song.title} — ${song.artist} | Wavvy`;
  const description = `Listen to ${song.title} by ${song.artist} free on Wavvy. Trending tracks, playlists and synced lyrics, no ads.`;
  const url = `${SITE_URL}/song/${song.slug}`;
  const image = song.thumbnail || `${SITE_URL}/icon-512.png`;
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Wavvy", type: "music.song",
      images: [{ url: image, width: 480, height: 360, alt: `${song.title} — ${song.artist}` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SongPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const song = await findSong(slug);
  if (!song) notFound();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "MusicRecording",
    name: song.title,
    byArtist: { "@type": "MusicGroup", name: song.artist, url: `${SITE_URL}/artist/${song.artistSlug}` },
    url: `${SITE_URL}/song/${song.slug}`,
    ...(song.thumbnail ? { image: song.thumbnail } : {}),
    ...(song.durationSec ? { duration: `PT${Math.floor(song.durationSec / 60)}M${song.durationSec % 60}S` } : {}),
    ...(song.mood ? { genre: song.mood } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SongShareClient slug={song.slug} title={song.title} artist={song.artist} thumbnail={song.thumbnail} />
    </>
  );
}
