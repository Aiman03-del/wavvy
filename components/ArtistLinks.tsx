"use client";
import Link from "next/link";
import { splitArtists, artistSlug } from "@/lib/artistName";

/**
 * Artist credit with a link per singer: a duet ("Arijit Singh & Shreya
 * Ghoshal") links each name to that singer's own profile — there is no
 * combined duet page.
 */
export default function ArtistLinks({
  credit,
  className = "",
  linkClassName = "hover:underline",
}: {
  credit: string;
  className?: string;
  linkClassName?: string;
}) {
  const singers = splitArtists(credit);
  return (
    <span className={className}>
      {singers.map((name, i) => (
        <span key={artistSlug(name)}>
          {i > 0 && " & "}
          <Link prefetch={false} href={`/artist/${artistSlug(name)}`} className={linkClassName}>
            {name}
          </Link>
        </span>
      ))}
    </span>
  );
}
