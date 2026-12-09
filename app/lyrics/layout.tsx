import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Synced Lyrics — Wavvy",
  description: "Read synced lyrics on Wavvy while songs play. Lines highlight as they are sung — tap any line to jump to that part of the song.",
  alternates: { canonical: "/lyrics" },
  openGraph: {
    title: "Synced Lyrics — Wavvy",
    description: "Read synced lyrics on Wavvy while songs play. Lines highlight as they are sung — tap any line to jump to that part of the song.",
    url: "/lyrics",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Synced Lyrics — Wavvy",
    description: "Read synced lyrics on Wavvy while songs play. Lines highlight as they are sung — tap any line to jump to that part of the song.",
    images: ["/icon-512.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
