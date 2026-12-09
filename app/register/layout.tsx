import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account — Wavvy",
  description: "Create a free Wavvy account to build playlists, like songs, follow artists and request songs with Wavvy AI.",
  alternates: { canonical: "/register" },
  openGraph: {
    title: "Create Account — Wavvy",
    description: "Create a free Wavvy account to build playlists, like songs, follow artists and request songs with Wavvy AI.",
    url: "/register",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Create Account — Wavvy",
    description: "Create a free Wavvy account to build playlists, like songs, follow artists and request songs with Wavvy AI.",
    images: ["/icon-512.png"],
  },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
