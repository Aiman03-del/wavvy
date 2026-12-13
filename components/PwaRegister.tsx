"use client";

/**
 * Registers the service worker (installable PWA) and, when Chrome offers
 * installation, shows a small dismissible "Install app" button. Installed
 * (standalone) mode keeps the media session alive far better on mobile
 * than a browser tab when the screen locks or another app opens.
 */
import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function PwaRegister() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && typeof navigator.serviceWorker?.register === "function") {
      // Register after first paint/idle so it never competes with
      // the page itself on slow mobile data.
      const register = () => {
        navigator.serviceWorker.register("/sw.js").then((reg) => {
          // Check for a newer worker on every return to the app, so a
          // deploy (e.g. a player fix) reaches the phone promptly
          // instead of the cached shell running old code for days.
          const check = () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); };
          document.addEventListener("visibilitychange", check);
          window.addEventListener("focus", check);
        }).catch(() => {});
        // New worker took control (new deploy): reload ONCE so the
        // fresh HTML/JS actually runs. Guarded per tab session and
        // skipped while music is playing so it never cuts a song.
        let reloading = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (reloading) return;
          try {
            if (sessionStorage.getItem("wavvy-sw-reloaded") === "1") return;
            if (document.body.dataset.wavvyPlaying === "1") return;
            sessionStorage.setItem("wavvy-sw-reloaded", "1");
          } catch {}
          reloading = true;
          window.location.reload();
        });
      };
      if (document.readyState === "complete") {
        if (window.requestIdleCallback) window.requestIdleCallback(register, { timeout: 4000 });
        else window.setTimeout(register, 1500);
      } else {
        window.addEventListener("load", register, { once: true });
      }
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    try {
      setDismissed(localStorage.getItem("wavvy-install-dismissed") === "1");
    } catch {
      setDismissed(false);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!deferred || dismissed) return null;

  return (
    <div className="fixed right-3 bottom-40 md:bottom-28 z-50 flex items-center gap-1 rounded-full bg-white text-black pl-4 pr-1.5 py-1.5">
      <button
        type="button"
        className="flex items-center gap-2 text-sm font-semibold"
        onClick={async () => {
          await deferred.prompt();
          const choice = await deferred.userChoice.catch(() => null);
          if (choice?.outcome === "accepted") setDeferred(null);
        }}
      >
        <Download size={16} /> Install app
      </button>
      <button
        type="button"
        aria-label="Dismiss install prompt"
        className="p-1.5 rounded-full hover:bg-black/10"
        onClick={() => {
          setDismissed(true);
          try {
            localStorage.setItem("wavvy-install-dismissed", "1");
          } catch {}
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}
