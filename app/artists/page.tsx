"use client";

/** Artists: all artist profiles grid. Follow requires login. */
import Link from "next/link";
import { BadgeCheck, Play } from "lucide-react";
import { slugify } from "@/lib/artists";
import AppShell from "@/components/AppShell";
import ArtistPhoto from "@/components/ArtistPhoto";
import { useLibrary } from "@/components/Library";

export default function Page() {
  const { artists, follows, toggleFollow, user } = useLibrary();
  return (
    <AppShell>
      <section className="pt-2 sm:pt-4">
        <h1 data-fade className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Artists
        </h1>
        <p data-fade className="mt-1 text-sm text-[#a8bed8]">
          Every singer on Wavvy gets a profile automatically — from Bangla bands like Warfaze, Nemesis, Artcell and Aurthohin to Coke Studio Bangla, Arijit Singh and global stars. Open a profile to play their songs, or follow them to keep them in your library.
        </p>
        <div data-reveal className="mt-6 grid grid-cols-2 gap-2 pb-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {artists.map((a) => {
            const slug = slugify(a.name);
            const following = follows.has(slug);
            return (
              <div key={a.name} className="group rounded-md border border-[#22405f] bg-[#0e2438] p-3 transition-colors hover:bg-[#10263f]">
                <Link href={`/artist/${slug}`} className="block">
                  <span className="relative block">
<ArtistPhoto name={a.name} photo={a.photo} className="w-full" />
                    <span
                      className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full text-white opacity-0 transition-opacity group-hover:opacity-100"
                      style={{ background: "var(--accent)" }}
                    >
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </span>
                  <span className="mt-3 flex min-w-0 items-center gap-1.5 text-[15px] font-semibold text-white">
                    <span className="truncate">{a.name}</span>
                    <BadgeCheck className="h-4 w-4 shrink-0" style={{ color: "var(--accent2)" }} />
                  </span>
                  <span className="mt-1 block text-[13px] text-[#a8bed8]">
                    Artist · {a.count} {a.count === 1 ? "song" : "songs"}
                  </span>
                </Link>
                <button
                  onClick={() => toggleFollow(slug)}
                  className={`mt-3 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    following
                      ? "bg-white text-black"
                      : "border border-[#2c4f73] text-white hover:border-[#7fb6d4]"
                  }`}
                >
                  {following ? "Following" : user ? "Follow" : "Log in to follow"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
