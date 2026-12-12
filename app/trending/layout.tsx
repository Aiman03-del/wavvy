import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All Songs — Wavvy",
  description: "Every song on Wavvy in one place — trending first, then the full catalog of Bangla band hits, Hindi, Pakistani and global tracks, free with synced lyrics.",
  alternates: { canonical: "/trending" },
  openGraph: {
    title: "All Songs — Wavvy",
    description: "Every song on Wavvy in one place — trending first, then the full catalog of Bangla band hits, Hindi, Pakistani and global tracks, free with synced lyrics.",
    url: "/trending",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "All Songs — Wavvy",
    description: "Every song on Wavvy in one place — trending first, then the full catalog of Bangla band hits, Hindi, Pakistani and global tracks, free with synced lyrics.",
    images: ["/icon-512.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
