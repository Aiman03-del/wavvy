import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log In — Wavvy",
  description: "Log in to Wavvy to create playlists, like songs, follow artists and add songs with Wavvy AI.",
  alternates: { canonical: "/login" },
  openGraph: {
    title: "Log In — Wavvy",
    description: "Log in to Wavvy to create playlists, like songs, follow artists and add songs with Wavvy AI.",
    url: "/login",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Log In — Wavvy",
    description: "Log in to Wavvy to create playlists, like songs, follow artists and add songs with Wavvy AI.",
    images: ["/icon-512.png"],
  },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
