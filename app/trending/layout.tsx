import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trending Songs — Wavvy",
  description: "Listen to the most played trending songs on Wavvy right now — Bangla band hits, Hindi, Pakistani and global chart tracks, free with synced lyrics.",
  alternates: { canonical: "/trending" },
  openGraph: {
    title: "Trending Songs — Wavvy",
    description: "Listen to the most played trending songs on Wavvy right now — Bangla band hits, Hindi, Pakistani and global chart tracks, free with synced lyrics.",
    url: "/trending",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trending Songs — Wavvy",
    description: "Listen to the most played trending songs on Wavvy right now — Bangla band hits, Hindi, Pakistani and global chart tracks, free with synced lyrics.",
    images: ["/icon-512.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
