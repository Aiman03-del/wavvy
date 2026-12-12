import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import PlayerProvider from "@/components/PlayerProvider";
import LoadingScreen from "@/components/LoadingScreen";
import LibraryProvider from "@/components/Library";
import PwaRegister from "@/components/PwaRegister";
import ToastProvider from "@/components/Toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "600", "700", "800"],
  display: "swap",
  preload: false,
});

/* Editorial serif for display type — Wavvy's own voice. */
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://wavvyplay.vercel.app"),
  title: "Wavvy — Music that moves with you",
  description:
    "Stream trending tracks, mood playlists and synced lyrics. Free music streaming, no ads, ever.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Wavvy — Music that moves with you",
    description:
      "Stream trending tracks, mood playlists and synced lyrics. Free music streaming, no ads, ever.",
    url: "/",
    siteName: "Wavvy",
    type: "website",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Wavvy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wavvy — Music that moves with you",
    description:
      "Stream trending tracks, mood playlists and synced lyrics. Free music streaming, no ads, ever.",
    images: ["/icon-512.png"],
  },
  keywords: ["Wavvy", "music streaming", "Bangla songs", "trending songs", "playlists", "lyrics"],
  robots: { index: true, follow: true },
  verification: {
    google: [
      "5UT-1hQTi8hId3QJxuQFC2GxT-s0Ces5f5X93cnP7n8",
      "NRbOvLcr4B-AFUbVTvXn1vcSLae3s6NClXbNUHFL4ZY",
    ],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Wavvy" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07182f",
};

const themeScript = `try{var q=new URLSearchParams(location.search).get('theme');var ok=['blue','green','violet','rose','orange'];var t=ok.indexOf(q)>-1?q:localStorage.getItem('wavvy-theme');if(t&&ok.indexOf(t)>-1){document.documentElement.setAttribute('data-theme',t);if(q)localStorage.setItem('wavvy-theme',t);}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="blue" suppressHydrationWarning>
      <head>
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-5MWGHDKSFY" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-5MWGHDKSFY');`,
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Wavvy",
              url: "https://wavvyplay.vercel.app",
              description: "Stream trending tracks, mood playlists and synced lyrics. Free music streaming, no ads, ever.",
              potentialAction: {
                "@type": "SearchAction",
                target: "https://wavvyplay.vercel.app/trending?q={search_term_string}",
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
      </head>
      <body className={`${inter.variable} ${fraunces.variable} antialiased`}>
        <LoadingScreen />
        <ToastProvider><PlayerProvider><LibraryProvider>{children}</LibraryProvider></PlayerProvider></ToastProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
