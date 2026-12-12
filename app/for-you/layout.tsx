import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "For You — Wavvy",
  description:
    "Your personal auto-playlist on Wavvy, rebuilt from the last songs you played — same mood, same artists, ready to listen now. Free, no ads.",
  alternates: { canonical: "/for-you" },
  openGraph: {
    title: "For You — Wavvy",
    description:
      "Your personal auto-playlist on Wavvy, rebuilt from the last songs you played — same mood, same artists, ready to listen now. Free, no ads.",
    url: "/for-you",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "For You — Wavvy",
    description:
      "Your personal auto-playlist on Wavvy, rebuilt from the last songs you played — same mood, same artists, ready to listen now. Free, no ads.",
    images: ["/icon-512.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
