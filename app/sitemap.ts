import type { MetadataRoute } from "next";
import { getCatalogSongs, getCatalogArtists } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [songs, artists] = await Promise.all([
    getCatalogSongs().catch(() => []),
    getCatalogArtists().catch(() => []),
  ]);
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/trending`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/for-you`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/artists`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/agent`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/lyrics`, changeFrequency: "weekly", priority: 0.5 },
  ];
  for (const a of artists) pages.push({ url: `${SITE_URL}/artist/${a.slug}`, changeFrequency: "weekly", priority: 0.7 });
  for (const s of songs) pages.push({
    url: `${SITE_URL}/song/${s.slug}`,
    lastModified: s.createdAt ? new Date(s.createdAt) : undefined,
    changeFrequency: "monthly", priority: 0.6,
  });
  return pages;
}
