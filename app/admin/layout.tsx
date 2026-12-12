import type { Metadata } from "next";

/** Admin area: never indexed, never linked from public pages. */
export const metadata: Metadata = {
  title: "Admin — Wavvy",
  description: "Wavvy admin panel.",
  robots: { index: false, follow: false, nocache: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
