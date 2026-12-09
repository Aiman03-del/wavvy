import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Profile — Wavvy",
  description: "Your Wavvy profile, playlists, liked songs and followed artists.",
  alternates: { canonical: "/profile" },
  openGraph: {
    title: "Your Profile — Wavvy",
    description: "Your Wavvy profile, playlists, liked songs and followed artists.",
    url: "/profile",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Your Profile — Wavvy",
    description: "Your Wavvy profile, playlists, liked songs and followed artists.",
    images: ["/icon-512.png"],
  },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
