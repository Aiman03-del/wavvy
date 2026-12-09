"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useLibrary } from "@/components/Library";

const THEMES = [
  { id: "blue", label: "Blue", dot: "#2f7fb3" }, { id: "green", label: "Green", dot: "#1a9e54" },
  { id: "violet", label: "Violet", dot: "#7c5cd6" }, { id: "rose", label: "Rose", dot: "#d63a52" },
  { id: "orange", label: "Orange", dot: "#d96c1e" },
];
const inputCls = "w-full rounded-2xl border border-[#2c4f73] bg-[#0a1f3a] px-3.5 py-3 text-[15px] text-white placeholder:text-[#7f97b5] hover:border-[#7fb6d4] focus:border-[#7fb6d4] focus:outline-none";

export default function Page() {
  const { user, setUser, showNotice, showError } = useLibrary();
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [theme, setTheme] = useState("blue");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) setName(user.name); }, [user]);
  useEffect(() => { const t = localStorage.getItem("wavvy-theme"); if (t) setTheme(t); }, []);
  const applyTheme = (id: string) => {
    setTheme(id); document.documentElement.setAttribute("data-theme", id);
    try { localStorage.setItem("wavvy-theme", id); } catch {}
    showNotice("Theme updated");
  };
  if (!user) return (
    <AppShell><section className="pt-4">
      <h1 className="font-display text-4xl font-semibold text-white">Settings</h1>
      <p className="mt-3 text-[#a8bed8]">Log in to change your settings.</p>
      <Link href="/login?next=/settings" className="btn-press mt-5 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black">Log in</Link>
    </section></AppShell>
  );
  const saveName = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Could not save."); showError(data.error || "Could not save."); return; }
      setUser(data.user); showNotice("Name updated");
    } catch { setError("Could not reach the server."); showError("Could not reach the server."); } finally { setBusy(false); }
  };
  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword, newPassword }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Could not change password."); showError(data.error || "Could not change password."); return; }
      setCurrentPassword(""); setNewPassword(""); showNotice("Password changed");
    } catch { setError("Could not reach the server."); showError("Could not reach the server."); } finally { setBusy(false); }
  };
  return (
    <AppShell><section className="max-w-xl pt-2 sm:pt-4">
      <h1 data-fade className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">Settings</h1>
      <p className="mt-1 text-sm text-[#a8bed8]">{user.email}</p>
      {error && <p className="mt-5 rounded-md bg-[#e91429] px-4 py-3 text-sm font-medium text-white" role="alert">{error}</p>}
      <form onSubmit={saveName} className="mt-8 rounded-xl border border-[#22405f] bg-[#0e2747] p-5">
        <h2 className="text-lg font-bold text-white">Profile name</h2>
        <label className="mt-4 block"><span className="mb-1.5 block text-sm font-bold text-white">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} /></label>
        <button disabled={busy} className="btn-press mt-4 rounded-full px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50" style={{ background: "var(--accent)" }}>Save name</button>
      </form>
      <form onSubmit={savePassword} className="mt-4 rounded-xl border border-[#22405f] bg-[#0e2747] p-5">
        <h2 className="text-lg font-bold text-white">Change password</h2>
        <label className="mt-4 block"><span className="mb-1.5 block text-sm font-bold text-white">Current password</span>
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required className={inputCls} /></label>
        <label className="mt-4 block"><span className="mb-1.5 block text-sm font-bold text-white">New password</span>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" required className={inputCls} /></label>
        <button disabled={busy} className="btn-press mt-4 rounded-full px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50" style={{ background: "var(--accent)" }}>Change password</button>
      </form>
      <div className="mt-4 rounded-xl border border-[#22405f] bg-[#0e2747] p-5">
        <h2 className="text-lg font-bold text-white">Theme</h2>
        <p className="mt-1 text-sm text-[#a8bed8]">Accent colour for the whole app, logo included.</p>
        <div className="mt-4 flex flex-wrap gap-3">{THEMES.map((t) => (
          <button key={t.id} onClick={() => applyTheme(t.id)} className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold text-white ${theme === t.id ? "border-white" : "border-[#2c4f73] hover:border-[#7fb6d4]"}`}>
            <span className="h-4 w-4 rounded-full" style={{ background: t.dot }} />{t.label}
          </button>))}
        </div>
      </div>
    </section></AppShell>
  );
}
