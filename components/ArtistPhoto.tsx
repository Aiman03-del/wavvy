"use client";

/**
 * An artist's own portrait in a 3:4 frame (never a song thumbnail).
 * object-cover anchored to the top so faces are not cut; when there is
 * no photo — or it fails to load — a flat initials avatar shows instead.
 */
import { useEffect, useState } from "react";
import { artistInitials } from "@/lib/artistPhotos";

export default function ArtistPhoto({
  name,
  photo,
  className = "",
  initialsClass = "text-4xl",
}: {
  name: string;
  photo?: string;
  className?: string;
  initialsClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [photo]);
  const show = photo && !failed;
  return (
    <span
      className={`relative grid aspect-[3/4] place-items-center overflow-hidden rounded-sm bg-[var(--surface-3)] ${className}`}
    >
      <span aria-hidden="true" className={`relative font-bold text-white/90 ${initialsClass}`}>
        {artistInitials(name) || "♪"}
      </span>
      {show && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          onLoad={(e) => { if (e.currentTarget.naturalWidth < 8) setFailed(true); }}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      )}
    </span>
  );
}
