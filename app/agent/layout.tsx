import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ask Wavvy AI — Add Any Song",
  description: "Tell Wavvy AI a song and artist name. It searches, shows matching results, and adds real songs to your library automatically. Free, no ads.",
  alternates: { canonical: "/agent" },
  openGraph: {
    title: "Ask Wavvy AI — Add Any Song",
    description: "Tell Wavvy AI a song and artist name. It searches, shows matching results, and adds real songs to your library automatically. Free, no ads.",
    url: "/agent",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ask Wavvy AI — Add Any Song",
    description: "Tell Wavvy AI a song and artist name. It searches, shows matching results, and adds real songs to your library automatically. Free, no ads.",
    images: ["/icon-512.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
