"use client";
import Link from "next/link";
import { Heart, ListMusic, Settings, Users } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useLibrary } from "@/components/Library";

export default function Page() {
  const { user, myPlaylists, liked, follows } = useLibrary();
  if (!user) return (
    <AppShell><section className="pt-4">
      <h1 className="font-display text-4xl font-semibold text-white">Profile</h1>
      <p className="mt-3 text-[color:var(--muted)]">Log in to see your profile.</p>
      <Link href="/login?next=/profile" className="btn-press mt-5 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black">Log in</Link>
    </section></AppShell>
  );
  const stats = [
    { icon: ListMusic, label: "Playlists", value: myPlaylists.length, href: "/library" },
    { icon: Heart, label: "Liked songs", value: liked.size, href: "/library" },
    { icon: Users, label: "Followed artists", value: follows.size, href: "/library" },
  ];
  return (
    <AppShell><section className="pt-2 sm:pt-4">
      <div data-fade className="flex flex-wrap items-center gap-5">
        <span className="grid h-24 w-24 place-items-center rounded-full text-4xl font-extrabold text-white sm:h-32 sm:w-32" style={{ background: "var(--accent)" }}>
          {user.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[color:var(--muted)]">Profile</p>
          <h1 className="truncate text-[36px] font-extrabold tracking-tight text-white sm:text-[48px]">{user.name}</h1>
          <p className="truncate text-sm text-[color:var(--muted)]">{user.email}</p>
          <Link href="/settings" className="mt-3 inline-flex items-center gap-2 rounded-full border border-[color:var(--border-strong)] px-4 py-2 text-sm font-semibold text-white hover:border-[color:var(--accent2)]">
            <Settings className="h-4 w-4" /> Edit profile
          </Link>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} data-reveal className="rounded-lg border border-[color:var(--border)] bg-[var(--panel)] p-3 hover:bg-[var(--surface-hover)] sm:p-5">
            <s.icon className="h-6 w-6" style={{ color: "var(--accent2)" }} />
            <p className="mt-3 text-2xl font-extrabold sm:text-3xl text-white">{s.value}</p>
            <p className="truncate text-xs text-[color:var(--muted)] sm:text-sm">{s.label}</p>
          </Link>
        ))}
      </div>
      <h2 className="mt-10 text-2xl font-bold text-white">Your playlists</h2>
      {myPlaylists.length ? (
        <ul className="mt-4 space-y-1">{myPlaylists.map((p) => (
          <li key={p.id}><Link href={`/playlist/${p.id}`} className="flex items-center gap-3 rounded-md px-3 py-3 hover:bg-[var(--surface)]">
            <span className="grid h-11 w-11 place-items-center rounded bg-[var(--surface-3)]"><ListMusic className="h-5 w-5 text-[color:var(--muted)]" /></span>
            <span className="min-w-0"><span className="block truncate font-medium text-white">{p.name}</span>
            <span className="block text-xs text-[color:var(--muted)]">{p.songIds.length} songs</span></span>
          </Link></li>))}
        </ul>
      ) : <p className="mt-3 text-sm text-[color:var(--muted)]">No playlists yet. Create one from Your Library.</p>}
    </section></AppShell>
  );
}
