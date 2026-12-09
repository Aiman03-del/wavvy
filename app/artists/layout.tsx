import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Artists — Wavvy",
  description: "Browse every artist on Wavvy — Bangla bands like Warfaze and Nemesis, Coke Studio Bangla, Arijit Singh and global stars — with profiles, songs and follow.",
  alternates: { canonical: "/artists" },
  openGraph: {
    title: "Artists — Wavvy",
    description: "Browse every artist on Wavvy — Bangla bands like Warfaze and Nemesis, Coke Studio Bangla, Arijit Singh and global stars — with profiles, songs and follow.",
    url: "/artists",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Artists — Wavvy",
    description: "Browse every artist on Wavvy — Bangla bands like Warfaze and Nemesis, Coke Studio Bangla, Arijit Singh and global stars — with profiles, songs and follow.",
    images: ["/icon-512.png"],
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
