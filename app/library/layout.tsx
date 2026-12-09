import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Library — Wavvy",
  description: "Your Wavvy library: playlists, liked songs, followed artists, listening history and offline downloads in one place.",
  alternates: { canonical: "/library" },
  openGraph: {
    title: "Your Library — Wavvy",
    description: "Your Wavvy library: playlists, liked songs, followed artists, listening history and offline downloads in one place.",
    url: "/library",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Your Library — Wavvy",
    description: "Your Wavvy library: playlists, liked songs, followed artists, listening history and offline downloads in one place.",
    images: ["/icon-512.png"],
  },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
