import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  experimental: {
    // Only the icons actually used end up in the bundle.
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        // API data (songs, users, counts) must never be cached —
        // realtime polling has to see fresh data every time.
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
      {
        // Service worker must always be revalidated so updates land.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }],
      },
    ];
  },
};
export default nextConfig;
