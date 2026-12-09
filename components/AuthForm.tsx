"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";
import { useLibrary } from "@/components/Library";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { setUser, showNotice, showError } = useLibrary();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; user?: { id: string; name: string; email: string } };
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        showError(data.error || "Something went wrong. Please try again.");
        return;
      }
      if (data.user) setUser(data.user);
      showNotice(isRegister ? `Welcome to Wavvy${data.user ? `, ${data.user.name}` : ""}!` : `Welcome back${data.user ? `, ${data.user.name}` : ""}!`);
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      showError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    "w-full rounded-2xl border border-[color:var(--border-strong)] bg-[var(--panel-deep)] px-3.5 py-3 text-[15px] text-white placeholder:text-[color:var(--muted-2)] hover:border-[color:var(--accent2)] focus:border-[color:var(--accent2)] focus:outline-none";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-deep)]">
      <header className="border-b border-[color:var(--border)] px-6 py-5">
        <Link href="/" aria-label="Wavvy home">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-[420px] rounded-xl border border-[color:var(--border)] bg-[var(--surface-2)] px-6 py-10 sm:px-12">
          <h1 className="text-center text-[32px] font-extrabold tracking-tight text-white">
            {isRegister ? "Sign up to start listening" : "Log in to Wavvy"}
          </h1>
          <p className="mt-2 text-center text-sm text-[color:var(--muted)]">
            {isRegister
              ? "Create playlists and save the songs you love."
              : "Welcome back. Your playlists are waiting."}
          </p>
          {error && (
            <p className="mt-5 rounded-md bg-[#e91429] px-4 py-3 text-sm font-medium text-white" role="alert">
              {error}
            </p>
          )}
          <form onSubmit={submit} className="mt-7 space-y-4">
            {isRegister && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-bold text-white">Name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  required
                  className={inputCls}
                />
              </label>
            )}
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-white">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                required
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-white">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                className={inputCls}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="btn-press w-full rounded-full py-3.5 text-[15px] font-bold text-white disabled:opacity-50"
              style={{ background: "var(--accent)" }}
            >
              {busy ? "Please wait…" : isRegister ? "Sign up" : "Log in"}
            </button>
          </form>
          <p className="mt-7 text-center text-sm text-[color:var(--muted)]">
            {isRegister ? "Already have an account? " : "Don't have an account? "}
            <Link
              href={`${isRegister ? "/login" : "/register"}?next=${encodeURIComponent(next)}`}
              className="font-semibold text-white underline hover:text-[color:var(--accent2)]"
            >
              {isRegister ? "Log in here" : "Sign up for Wavvy"}
            </Link>
          </p>
          <p className="mt-4 text-center text-xs text-[#6a6a6a]">
            You can listen to every song without an account. An account is only needed to create
            playlists.
          </p>
        </div>
      </main>
    </div>
  );
}
