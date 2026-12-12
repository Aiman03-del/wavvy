import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogArtists } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const artists = await getCatalogArtists().catch(() => []);
  const artist = artists.find((a) => a.slug === slug);
  if (!artist) {
    const first = slug.split("-and-")[0];
    const duetRedirect = Boolean(first && first !== slug && artists.some((a) => a.slug === first));
    if (artists.length > 0 && !duetRedirect) notFound();
    return { title: "Artist not found | Wavvy", robots: { index: false, follow: true } };
  }
  const title = `${artist.name} — songs on Wavvy`;
  const description = `Listen to ${artist.count} song${artist.count === 1 ? "" : "s"} by ${artist.name} free on Wavvy. Playlists, synced lyrics, no ads.`;
  const url = `${SITE_URL}/artist/${artist.slug}`;
  const image = artist.photo || artist.cover || `${SITE_URL}/icon-512.png`;
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Wavvy", type: "profile", images: [{ url: image, alt: artist.name }] },
    twitter: { card: "summary_large_image", title, description, images: [image] } };
}

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artists = await getCatalogArtists().catch(() => []);
  // Real 404 for unknown artists instead of a soft-404 page. Guards:
  // an empty catalog means the store was unreachable, so never 404 then;
  // old combined-duet slugs still redirect client-side to the first singer.
  if (artists.length > 0 && !artists.some((a) => a.slug === slug)) {
    const first = slug.split("-and-")[0];
    if (!(first && first !== slug && artists.some((a) => a.slug === first))) notFound();
  }
  return children;
}
