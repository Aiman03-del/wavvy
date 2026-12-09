import type { Metadata } from "next";
import { getCatalogArtists } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const artist = (await getCatalogArtists().catch(() => [])).find((a) => a.slug === slug);
  if (!artist) return { title: "Artist | Wavvy" };
  const title = `${artist.name} — songs on Wavvy`;
  const description = `Listen to ${artist.count} song${artist.count === 1 ? "" : "s"} by ${artist.name} free on Wavvy. Playlists, synced lyrics, no ads.`;
  const url = `${SITE_URL}/artist/${artist.slug}`;
  const image = artist.photo || artist.cover || `${SITE_URL}/icon-512.png`;
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Wavvy", type: "profile", images: [{ url: image, alt: artist.name }] },
    twitter: { card: "summary_large_image", title, description, images: [image] } };
}
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
