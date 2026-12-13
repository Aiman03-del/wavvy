"use client";

/**
 * One persistent player for the whole app.
 *
 * It lives in the root layout, so the <audio> element and the hidden
 * YouTube iframe are never unmounted when navigating home <-> artist
 * <-> playlist — music keeps playing across pages. Pages only render
 * their own player-bar UI on top of this shared state.
 *
 * Playback smoothness notes:
 * - The YouTube iframe stays IN the viewport at a real 320x180 size,
 *   covered by the player bar / bottom nav. Offscreen (-9999px) or
 *   opacity:0 iframes get throttled by the browser, which makes the
 *   audio stutter ("jitter"). Video is still never visible.
 * - Playback quality is pinned low via the iframe API (audio-only use).
 * - Progress state updates are throttled to ~2x/second; updating React
 *   state on every infoDelivery tick re-rendered the whole page and
 *   caused visible/audible jank on low-end devices.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Track } from "@/lib/tracks";
import { offlineObjectUrl } from "@/lib/offline";

export type PlayerApi = {
  current: Track | null;
  queue: Track[];
  queueIndex: number;
  playing: boolean;
  time: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: boolean;
  playQueue: (list: Track[], index: number) => void;
  toggle: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
  setMuted: (v: boolean | ((prev: boolean) => boolean)) => void;
  setShuffle: (v: boolean | ((prev: boolean) => boolean)) => void;
  setRepeat: (v: boolean | ((prev: boolean) => boolean)) => void;
};

const PlayerContext = createContext<PlayerApi | null>(null);

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}

export default function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const keepaliveRef = useRef<HTMLAudioElement>(null);
  const ytRef = useRef<HTMLIFrameElement>(null);
  // User intent ("I pressed play") kept separate from actual state.
  // Chrome/YouTube pause the embed when the screen locks or another app
  // opens; that must NOT be mistaken for the user pressing pause, or
  // auto-resume can never fire. Only explicit pause/stop clears this.
  const wantPlayingRef = useRef(false);
  // When the page was last hidden. Chrome/Android fires a Media Session
  // "pause" action by itself right after the screen locks / app switch
  // (it pauses media it thinks is backgrounded). Treating that as the
  // user pressing pause cleared wantPlaying and killed the watchdog —
  // the song then only resumed when Chrome came back to the front.
  // A pause action within a few seconds of hiding is the system's,
  // not the user's; a real lock-screen pause comes later and counts.
  const hiddenAtRef = useRef(0);
  const lastWatchdogRef = useRef(0);
  // Stall detection: last time the YouTube progress actually advanced.
  // If we are hidden, want playback, and progress has not moved for a
  // few seconds, plain playVideo is being ignored by the embed — the
  // watchdog then escalates (re-assert media session, seek-nudge).
  const lastProgressRef = useRef({ t: -1, at: 0 });
  const lastEscalateRef = useRef(0);
  const lastMsAssertRef = useRef(0);
  // Parallel WebAudio keepalive: a media element can be paused by the
  // system on app switch, but an AudioContext oscillator is a separate
  // audible stream that keeps the page unfrozen so timers/watchdog run.
  const oscRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);
  // Last real YouTube player state (1 playing, 2 paused, 0 ended...).
  const ytStateRef = useRef(-1);
  const stateRef = useRef({ queue, queueIndex, shuffle, repeat, playing, time, duration, volume, muted });
  stateRef.current = { queue, queueIndex, shuffle, repeat, playing, time, duration, volume, muted };
  // Throttle progress re-renders; remember last pushed time + wall clock.
  const lastTimePush = useRef({ t: -1, at: 0 });
  // Guard against duplicate "ended" events (onStateChange + infoDelivery).
  const endedForRef = useRef<string>("");
  // Resume playback: last song + position + queue in localStorage.
  const pendingResumeRef = useRef(0);
  const resumeStartRef = useRef(0);
  const restoredRef = useRef(false);
  const saveResume = useCallback(() => {
    try {
      const { queue: q, queueIndex: qi, time: t, duration: d } = stateRef.current;
      if (!q.length || qi < 0 || !q[qi]) return;
      localStorage.setItem(
        "wavvy-resume",
        JSON.stringify({ queue: q.slice(0, 100), queueIndex: Math.min(qi, 99), time: t, duration: d, savedAt: Date.now() })
      );
    } catch {}
  }, []);
  // Restore once on entry: show last song at saved position, paused.
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    try {
      const raw = localStorage.getItem("wavvy-resume");
      if (!raw) return;
      const data = JSON.parse(raw) as { queue?: Track[]; queueIndex?: number; time?: number; duration?: number };
      const q = (data.queue || []).filter((t) => t && t.id != null && t.title && (t.src || t.youtubeId));
      const qi = Math.min(Math.max(0, data.queueIndex || 0), q.length - 1);
      if (!q.length || qi < 0) return;
      const t = Math.max(0, Number(data.time) || 0);
      pendingResumeRef.current = t;
      resumeStartRef.current = Math.floor(t);
      setQueue(q); setQueueIndex(qi); setPlaying(false);
      pushTime(t, true);
      setDuration(Number(data.duration) || q[qi].durationSec || 0);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Save periodically, on pause, and when leaving/hiding the page.
  useEffect(() => {
    const iv = setInterval(saveResume, 2000);
    const onHide = () => { if (document.visibilityState === "hidden") saveResume(); };
    window.addEventListener("beforeunload", saveResume);
    window.addEventListener("pagehide", saveResume);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(iv);
      window.removeEventListener("beforeunload", saveResume);
      window.removeEventListener("pagehide", saveResume);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [saveResume]);
  useEffect(() => { if (!playing) saveResume(); }, [playing, saveResume]);

  const current = queueIndex >= 0 ? queue[queueIndex] || null : null;

  const pushTime = useCallback((t: number, force = false) => {
    const now = Date.now();
    if (
      !force &&
      now - lastTimePush.current.at < 500 &&
      Math.abs(t - lastTimePush.current.t) < 1
    )
      return;
    lastTimePush.current = { t, at: now };
    setTime(t);
  }, []);

  const ytCommand = useCallback((func: string, args: unknown[] = []) => {
    ytRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "*"
    );
  }, []);

  const applyYtSettings = useCallback(() => {
    const { volume: v, muted: m } = stateRef.current;
    // Critical: setVolume alone does NOT clear the player's muted
    // state. When Chrome/YouTube resume a hidden embed (screen lock /
    // app switch) it can come back playing-but-muted — progress moves,
    // no sound. Always unMute (unless the user muted) + setVolume.
    if (m) {
      ytCommand("mute");
    } else {
      ytCommand("unMute");
      ytCommand("setVolume", [Math.max(1, Math.round(v * 100))]);
    }
    // Audio-only: lowest video quality = least decode/network load.
    ytCommand("setPlaybackQuality", ["small"]);
    ytCommand("setPlaybackQualityRange", ["small", "small"]);
  }, [ytCommand]);

  /* Background playback (mobile Chrome):
     - Uploaded-audio songs play through <audio> + Media Session and
       genuinely keep playing with the screen locked / in other apps.
     - YouTube-embed songs: Chrome/YouTube pause hidden embeds. Best
       effort only: a near-inaudible keepalive loop (25 Hz, phone
       speakers can't reproduce it) keeps this page's media session
       alive so timers aren't frozen, and a watchdog re-sends playVideo
       while the user still wants playback. This fights the pause but
       YouTube can still win — installing the PWA helps, uploaded
       audio is the only guaranteed background path. No audio is ever
       downloaded/ripped from YouTube. */
  const keepaliveUrlRef = useRef<string>("");
  const startKeepalive = useCallback(() => {
    const k = keepaliveRef.current;
    if (!k) return;
    // Android only: on iOS a second audio element can pause the song.
    if (!/Android/i.test(navigator.userAgent)) return;
    if (!keepaliveUrlRef.current) {
      // Generate the loop in-page instead of loading /keepalive.wav:
      // that file is produced by a prebuild script Vercel does not run,
      // so in production it 404s and the keepalive never played at all
      // (the real reason background playback died). 12 s long so the
      // browser counts it as eligible media (>3 s), 25 Hz so phone
      // speakers cannot reproduce it, level high enough to register
      // as audible playback so Android does not freeze the page.
      const rate = 11025, seconds = 12, n = rate * seconds;
      const buf = new ArrayBuffer(44 + n * 2);
      const v = new DataView(buf);
      const wstr = (off: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(off + i, t.charCodeAt(i)); };
      wstr(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); wstr(8, "WAVEfmt ");
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      wstr(36, "data"); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++)
        v.setInt16(44 + i * 2, Math.round(Math.sin((2 * Math.PI * 20 * i) / rate) * 6000), true);
      keepaliveUrlRef.current = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
      k.src = keepaliveUrlRef.current;
    }
    // Full element volume: Chrome only counts a stream as "audible"
    // (and keeps the page unfrozen / media session alive) above
    // about -72 dBFS. 20 Hz at this level is well above that for
    // Chrome's power meter but no phone speaker can reproduce it.
    k.volume = 1;
    if (k.paused) k.play().catch(() => {});
    // Parallel oscillator stream (see oscRef). 20 Hz, low gain: counts
    // as audible for Chrome's freeze exemption, inaudible on speakers.
    try {
      if (!oscRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC) {
          const ctx = new AC();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = 20;
          gain.gain.value = 0.03;
          osc.connect(gain).connect(ctx.destination);
          osc.start();
          oscRef.current = { ctx, gain };
        }
      }
      if (oscRef.current?.ctx.state === "suspended") void oscRef.current.ctx.resume().catch(() => {});
    } catch {}
  }, []);
  const stopKeepalive = useCallback(() => {
    keepaliveRef.current?.pause();
    try { void oscRef.current?.ctx.suspend().catch(() => {}); } catch {}
  }, []);
  // Re-assert OUR media session (metadata + handlers + playing state).
  // The YouTube iframe sets its own session; when it self-pauses on
  // hide, Android sees a paused session and can freeze/kill the page.
  // Reclaiming the session while hidden keeps the media notification
  // (and the page) alive. Throttled to every 2 s.
  const assertMediaSession = useCallback(() => {
    if (!("mediaSession" in navigator)) return;
    const now = Date.now();
    if (now - lastMsAssertRef.current < 2000) return;
    lastMsAssertRef.current = now;
    const song = stateRef.current.queue[stateRef.current.queueIndex];
    if (!song) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title, artist: song.artist, album: song.album || "Wavvy",
        artwork: song.cover
          ? [{ src: song.cover, sizes: "512x512" }]
          : song.youtubeId
            ? [{ src: `https://i.ytimg.com/vi/${song.youtubeId}/hqdefault.jpg`, sizes: "480x360" }]
            : [],
      });
      navigator.mediaSession.playbackState = "playing";
    } catch {}
  }, []);
  const resumeIfWanted = useCallback(() => {
    if (!wantPlayingRef.current) return;
    const song = stateRef.current.queue[stateRef.current.queueIndex];
    if (!song) return;
    if (song.youtubeId) {
      startKeepalive();
      assertMediaSession();
      // Even if state says "playing", it may be playing MUTED after a
      // background resume — always re-assert unMute + volume.
      applyYtSettings();
      // Always send playVideo: when hidden, infoDelivery stops and
      // ytStateRef stays stale at 1 while YouTube has really paused,
      // so gating on it meant the watchdog never actually resumed.
      // playVideo on an already-playing player is a harmless no-op.
      ytCommand("playVideo");
      applyYtSettings();
      // Stall escalation: hidden + progress frozen >4 s means the
      // embed is ignoring playVideo. A tiny seek-nudge forces the
      // player to re-buffer and start again even while hidden.
      if (document.visibilityState === "hidden") {
        const now = Date.now();
        const lp = lastProgressRef.current;
        if (lp.at && now - lp.at > 4000 && now - lastEscalateRef.current > 5000) {
          lastEscalateRef.current = now;
          const t = stateRef.current.time;
          if (t > 0) ytCommand("seekTo", [t + 0.05, true]);
          ytCommand("playVideo");
          applyYtSettings();
        }
      }
    } else if (audioRef.current?.paused && !audioRef.current.ended) {
      audioRef.current.play().catch(() => {});
    }
    if ("mediaSession" in navigator) {
      try { navigator.mediaSession.playbackState = "playing"; } catch {}
    }
  }, [ytCommand, applyYtSettings, startKeepalive, assertMediaSession]);

  // Screen lock / app switch: fight the hidden-embed pause immediately
  // and again as the page settles; on return, resume if still wanted.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") hiddenAtRef.current = Date.now();
      if (!wantPlayingRef.current) return;
      if (document.visibilityState === "hidden") {
        resumeIfWanted();
        [300, 1000, 2500].forEach((ms) => setTimeout(resumeIfWanted, ms));
      } else {
        resumeIfWanted();
      }
    };
    const onPageHide = () => resumeIfWanted();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageHide);
    window.addEventListener("focus", onPageHide);
    // Watchdog: while hidden and the user still wants playback, keep
    // asking the embed to play (keepalive audio prevents timer freeze).
    const iv = setInterval(() => {
      if (document.visibilityState === "hidden") resumeIfWanted();
    }, 900);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageHide);
      window.removeEventListener("focus", onPageHide);
      clearInterval(iv);
    };
  }, [resumeIfWanted]);

  const playQueue = useCallback(
    (list: Track[], index: number) => {
      const song = list[index];
      if (!song) return;
      const prevSong = stateRef.current.queue[stateRef.current.queueIndex];
      endedForRef.current = "";
      pendingResumeRef.current = 0;
      resumeStartRef.current = 0;
      setQueue(list);
      setQueueIndex(index);
      pushTime(0, true);
      setDuration(song.durationSec || 0);
      wantPlayingRef.current = true;
      ytStateRef.current = -1;
      setPlaying(true);
      // Keepalive only for YouTube songs; uploaded audio is its own
      // real media session and needs no help staying alive.
      if (song.youtubeId) startKeepalive();
      else stopKeepalive();
      try {
        const counts = JSON.parse(localStorage.getItem("wavvy-plays") || "{}");
        counts[String(song.id)] = (counts[String(song.id)] || 0) + 1;
        localStorage.setItem("wavvy-plays", JSON.stringify(counts));
        // Listening history stays on this device and powers For You.
        {
          const hist = JSON.parse(localStorage.getItem("wavvy-history") || "[]") as { id: string; at: number }[];
          const nextHist = [{ id: String(song.id), at: Date.now() }, ...hist.filter((h) => h.id !== String(song.id))].slice(0, 50);
          localStorage.setItem("wavvy-history", JSON.stringify(nextHist));
        }
      } catch {}
      // The agent-section embed must never overlap the main player.
      window.dispatchEvent(new Event("wavvy:stop-agent"));
      requestAnimationFrame(() => {
        if (song.youtubeId) {
          audioRef.current?.pause();
          // Same video already loaded (repeat / wrap-around): the iframe
          // is not remounted, so restart it explicitly.
          if (prevSong?.youtubeId === song.youtubeId) ytCommand("seekTo", [0, true]);
          ytCommand("playVideo");
          applyYtSettings();
        } else if (audioRef.current) {
          const a = audioRef.current;
          // Downloaded songs play from Cache Storage (works offline);
          // otherwise stream the uploaded file URL.
          void offlineObjectUrl(song.src).then((blobUrl) => {
            const target = blobUrl || song.src;
            if (target && a.src !== target) {
              if (a.src.startsWith("blob:")) URL.revokeObjectURL(a.src);
              a.src = target;
              a.load();
            }
            a.currentTime = 0;
            a.play().catch(() => {});
          });
        }
      });
    },
    [ytCommand, applyYtSettings, pushTime, startKeepalive, stopKeepalive]
  );

  /** auto=true when a song ended by itself (repeat-one applies then only). */
  const advance = useCallback(
    (auto: boolean) => {
      const { queue: q, queueIndex: qi, shuffle: sh, repeat: rp } = stateRef.current;
      if (!q.length || qi < 0) return;
      if (auto && rp) return playQueue(q, qi);
      let n = sh ? Math.floor(Math.random() * q.length) : (qi + 1) % q.length;
      if (sh && q.length > 1 && n === qi) n = (n + 1) % q.length;
      playQueue(q, n);
    },
    [playQueue]
  );
  const next = useCallback(() => advance(false), [advance]);

  const prev = useCallback(() => {
    const { queue: q, queueIndex: qi, time: t } = stateRef.current;
    if (!q.length || qi < 0) return;
    if (t > 3) {
      const song = q[qi];
      if (song?.youtubeId) ytCommand("seekTo", [0, true]);
      else if (audioRef.current) audioRef.current.currentTime = 0;
      pushTime(0, true);
      return;
    }
    playQueue(q, (qi - 1 + q.length) % q.length);
  }, [playQueue, ytCommand, pushTime]);

  const pause = useCallback(() => {
    // Explicit user/system pause: clear intent first so the background
    // watchdog never fights it, and stop the keepalive loop.
    wantPlayingRef.current = false;
    stopKeepalive();
    const song = stateRef.current.queue[stateRef.current.queueIndex];
    if (song?.youtubeId) ytCommand("pauseVideo");
    else audioRef.current?.pause();
    setPlaying(false);
    if ("mediaSession" in navigator) {
      try { navigator.mediaSession.playbackState = "paused"; } catch {}
    }
  }, [ytCommand, stopKeepalive]);

  const toggle = useCallback(() => {
    const { queue: q, queueIndex: qi, playing: isPlaying, time: t, duration: d } =
      stateRef.current;
    const song = q[qi];
    if (!song) return;
    if (song.youtubeId) {
      if (isPlaying && (ytStateRef.current === 1 || ytStateRef.current === 3)) {
        wantPlayingRef.current = false;
        stopKeepalive();
        ytCommand("pauseVideo");
        setPlaying(false);
      } else {
        window.dispatchEvent(new Event("wavvy:stop-agent"));
        if (pendingResumeRef.current > 0 && !(d > 0 && pendingResumeRef.current >= d - 0.5)) {
          ytCommand("seekTo", [pendingResumeRef.current, true]);
          pushTime(pendingResumeRef.current, true);
        }
        pendingResumeRef.current = 0;
        // Ended earlier: restart from the beginning.
        if (d > 0 && t >= d - 0.5) {
          ytCommand("seekTo", [0, true]);
          pushTime(0, true);
        }
        wantPlayingRef.current = true;
        startKeepalive();
        ytCommand("playVideo");
        applyYtSettings();
        setPlaying(true);
      }
    } else if (audioRef.current) {
      const a = audioRef.current;
      if (a.paused) {
        wantPlayingRef.current = true;
        const startAt = a.ended ? 0 : pendingResumeRef.current;
        pendingResumeRef.current = 0;
        const begin = () => {
          if (startAt > 0) {
            try { a.currentTime = startAt; } catch {}
            pushTime(startAt, true);
          } else if (a.ended) a.currentTime = 0;
          a.play().catch(() => {});
        };
        if (!a.src || (song.src && !a.src.endsWith(song.src) && !a.src.startsWith("blob:"))) {
          // Restored session / first play: prefer the offline copy.
          void offlineObjectUrl(song.src).then((blobUrl) => {
            a.src = blobUrl || song.src;
            a.load();
            begin();
          });
        } else begin();
      } else {
        wantPlayingRef.current = false;
        a.pause();
      }
    }
  }, [ytCommand, applyYtSettings, pushTime, startKeepalive, stopKeepalive]);

  const seek = useCallback(
    (seconds: number) => {
      if (!Number.isFinite(seconds)) return;
      const { queue: q, queueIndex: qi, duration: d } = stateRef.current;
      const song = q[qi];
      const target = Math.max(0, d > 0 ? Math.min(seconds, d) : seconds);
      pendingResumeRef.current = 0;
      if (song?.youtubeId) ytCommand("seekTo", [target, true]);
      else if (audioRef.current) audioRef.current.currentTime = target;
      pushTime(target, true);
      setTimeout(saveResume, 50);
    },
    [ytCommand, pushTime, saveResume]
  );

  /* Media Session: lock-screen / notification controls + background
     playback on Chrome mobile. Uploaded-audio tracks keep playing in
     the background via the <audio> element; YouTube embeds are
     best-effort (Chrome/YouTube may pause hidden embeds). */
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    if (current) {
      const artwork = current.cover
        ? [{ src: current.cover, sizes: "512x512" }]
        : current.youtubeId
          ? [{ src: `https://i.ytimg.com/vi/${current.youtubeId}/hqdefault.jpg`, sizes: "480x360" }]
          : [];
      try {
        ms.metadata = new MediaMetadata({
          title: current.title, artist: current.artist,
          album: current.album || "Wavvy", artwork,
        });
      } catch {}
    }
    ms.playbackState = playing || wantPlayingRef.current ? "playing" : "paused";
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try { ms.setActionHandler(action, handler); } catch {}
    };
    // Lock-screen play must work even when the embed was force-paused
    // by hiding (UI state may still say "playing" = user intent).
    set("play", () => {
      wantPlayingRef.current = true;
      if (stateRef.current.playing) resumeIfWanted();
      else toggle();
    });
    // System-initiated pause right after hiding (screen lock / app
    // switch) must not clear user intent — see hiddenAtRef. A genuine
    // lock-screen/notification pause arrives after that window.
    const systemPause = () =>
      document.visibilityState === "hidden" && Date.now() - hiddenAtRef.current < 4000;
    set("pause", () => { if (systemPause()) { resumeIfWanted(); } else pause(); });
    set("previoustrack", () => prev());
    set("nexttrack", () => next());
    set("seekto", (d) => { if (typeof d.seekTime === "number") seek(d.seekTime); });
    set("seekbackward", (d) => seek(stateRef.current.time - (d.seekOffset || 10)));
    set("seekforward", (d) => seek(stateRef.current.time + (d.seekOffset || 10)));
    set("stop", () => { if (!systemPause()) pause(); });
  }, [current, playing, toggle, pause, prev, next, seek, resumeIfWanted]);

  // Position state separately: reassigning metadata + handlers on every
  // 500 ms progress tick churns Android's media notification/session.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    if (duration > 0 && Number.isFinite(duration)) {
      try {
        navigator.mediaSession.setPositionState({
          duration, position: Math.min(time, duration), playbackRate: 1,
        });
      } catch {}
    }
  }, [time, duration]);

  const setVolumeClamped = useCallback((v: number) => {
    setVolume(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.8)));
  }, []);

  // Progress / state from the hidden YouTube embed. Registered once —
  // the iframe itself also lives here, so navigation cannot kill it.
  // NOTE: onStateChange sends `info` as a NUMBER (the player state),
  // while infoDelivery sends an object. Both shapes are handled.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      let host = "";
      try {
        host = new URL(e.origin).hostname;
      } catch {
        return;
      }
      if (!/youtube(-nocookie)?\.com$/.test(host)) return;
      const song = stateRef.current.queue[stateRef.current.queueIndex];
      if (!song?.youtubeId) return;
      try {
        const data = JSON.parse(e.data as string) as {
          event?: string;
          info?: number | { currentTime?: number; duration?: number; playerState?: number; muted?: boolean; volume?: number };
        };
        const handleState = (playerState: number) => {
          ytStateRef.current = playerState;
          if (playerState === 0) {
            // Ended -> next song (once per song instance).
            const key = `${song.youtubeId}:${stateRef.current.queueIndex}`;
            if (endedForRef.current === key) return;
            endedForRef.current = key;
            setPlaying(false);
            advance(true);
          } else if (playerState === 1) {
            setPlaying(true);
            startKeepalive();
            applyYtSettings();
          } else if (playerState === 2) {
            if (wantPlayingRef.current && document.visibilityState === "hidden") {
              // Force-paused by screen lock / app switch, not by the
              // user: keep intent + UI state, fight it via watchdog.
              setPlaying(true);
              [200, 800, 2000].forEach((ms) => setTimeout(resumeIfWanted, ms));
            } else {
              setPlaying(false);
            }
          }
          // 3 = buffering, -1/5 = unstarted/cued: keep current UI state
          // so the play/pause button does not flicker while loading.
        };
        if (data.event === "infoDelivery" && data.info && typeof data.info === "object") {
          if (typeof data.info.currentTime === "number") {
            pushTime(data.info.currentTime);
            if (Math.abs(data.info.currentTime - lastProgressRef.current.t) > 0.2)
              lastProgressRef.current = { t: data.info.currentTime, at: Date.now() };
          }
          if (typeof data.info.duration === "number" && data.info.duration > 0)
            setDuration((prev) =>
              Math.abs(prev - (data.info as { duration: number }).duration) > 0.5
                ? (data.info as { duration: number }).duration
                : prev
            );
          if (typeof data.info.playerState === "number") handleState(data.info.playerState);
          // Player reports itself muted but the user didn't mute and
          // wants playback: unmute immediately (background-resume bug).
          if (data.info.muted && !stateRef.current.muted && wantPlayingRef.current) {
            applyYtSettings();
          }
        }
        if (data.event === "onStateChange") {
          const ps =
            typeof data.info === "number"
              ? data.info
              : typeof data.info?.playerState === "number"
                ? data.info.playerState
                : null;
          if (ps !== null) handleState(ps);
        }
      } catch {}
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [advance, applyYtSettings, pushTime, startKeepalive, resumeIfWanted]);

  useEffect(() => {
    const a = audioRef.current;
    if (a) a.volume = muted ? 0 : volume;
    if (muted) ytCommand("mute");
    else {
      ytCommand("unMute");
      ytCommand("setVolume", [Math.max(1, Math.round(volume * 100))]);
    }
  }, [volume, muted, ytCommand, current?.youtubeId]);

  // Let CSS calm decorative animations (marquee/logo) while music plays.
  useEffect(() => {
    document.body.dataset.wavvyPlaying = playing ? "1" : "";
  }, [playing]);

  const api = useMemo<PlayerApi>(
    () => ({
      current,
      queue,
      queueIndex,
      playing,
      time,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      playQueue,
      toggle,
      pause,
      next,
      prev,
      seek,
      setVolume: setVolumeClamped,
      setMuted,
      setShuffle,
      setRepeat,
    }),
    [
      current, queue, queueIndex, playing, time, duration, volume, muted,
      shuffle, repeat, playQueue, toggle, pause, next, prev, seek, setVolumeClamped,
    ]
  );

  return (
    <PlayerContext.Provider value={api}>
      {children}
      {/* Persistent playback elements — mounted once in the root layout. */}
      {/* Near-inaudible keepalive loop for YouTube songs only (see
          startKeepalive). Never shown, no controls. */}
      <audio
        ref={keepaliveRef}
        loop
        preload="auto"
        aria-hidden="true"
        onTimeUpdate={() => {
          // Timer-driven watchdog can be frozen/throttled in the
          // background, but media-element events keep firing while
          // this loop plays. Use them as the real watchdog clock:
          // while hidden and the user still wants the song, keep
          // telling the YouTube embed to play, unmuted.
          if (!wantPlayingRef.current || document.visibilityState !== "hidden") return;
          const now = Date.now();
          if (now - lastWatchdogRef.current < 800) return;
          lastWatchdogRef.current = now;
          resumeIfWanted();
        }}
        onPause={() => {
          // Paused by the system (audio-focus loss / freeze) while the
          // user still wants the song: take it back. Explicit pauses
          // clear wantPlayingRef first, so this never fights the user.
          if (wantPlayingRef.current) setTimeout(startKeepalive, 300);
        }}
      />
      <audio
        ref={audioRef}
        preload="auto"
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={(e) => {
          setPlaying(false);
          // Paused by the system while hidden but user still wants
          // playback: try to resume (explicit pauses clear intent
          // first, so this never fights the user).
          if (wantPlayingRef.current && document.visibilityState === "hidden" && !e.currentTarget.ended) {
            setTimeout(resumeIfWanted, 400);
          }
        }}
        onTimeUpdate={(e) => pushTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          if (pendingResumeRef.current > 0 && pendingResumeRef.current < e.currentTarget.duration) {
            try { e.currentTarget.currentTime = pendingResumeRef.current; } catch {}
          }
        }}
        onEnded={() => advance(true)}
      />
      {current?.youtubeId && (
        // Opaque cover over the whole iframe strip on every page.
        // The floating mini-player / bottom nav (mobile) and pill
        // player (desktop) are inset rounded bars, so without this
        // the iframe text ("…VEVO") shows in the gaps around them.
        // Body colour so it blends with the page; z-35 sits above
        // the iframe (z-30) and below the player/nav (z-40).
        <div
          aria-hidden="true"
          style={{
            position: "fixed", right: 0, bottom: 0, width: 320, height: 64,
            zIndex: 35, pointerEvents: "none", background: "var(--bg)",
          }}
        />
      )}
      {current?.youtubeId && (
        // In-viewport at real size but fully covered by the player bar
        // (desktop) / bottom nav (mobile): z-30 sits under both (z-40).
        // Offscreen/opacity-0 iframes get throttled and audio stutters.
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            right: 0,
            bottom: 0,
            width: 320,
            height: 64,
            overflow: "hidden",
            zIndex: 30,
            pointerEvents: "none",
            background: "#000",
          }}
        >
          <iframe
            key={current.youtubeId}
            ref={ytRef}
            onLoad={() => {
              const w = ytRef.current?.contentWindow;
              w?.postMessage(
                JSON.stringify({ event: "listening", id: 2, channel: "widget" }),
                "*"
              );
              w?.postMessage(
                JSON.stringify({
                  event: "command",
                  func: "addEventListener",
                  args: ["onStateChange"],
                }),
                "*"
              );
              applyYtSettings();
              if (stateRef.current.playing) {
                if (pendingResumeRef.current > 0) ytCommand("seekTo", [pendingResumeRef.current, true]);
                ytCommand("playVideo");
              } else if (pendingResumeRef.current > 0) {
                ytCommand("seekTo", [pendingResumeRef.current, false]);
                ytCommand("pauseVideo");
              }
            }}
            src={`https://www.youtube.com/embed/${current.youtubeId}?autoplay=0&start=${resumeStartRef.current}&rel=0&enablejsapi=1&controls=0&playsinline=1&mute=0&vq=small`}
            title=""
            aria-hidden="true"
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            style={{
              width: 320,
              height: 180,
              border: 0,
              pointerEvents: "none",
            }}
          />
        </div>
      )}
    </PlayerContext.Provider>
  );
}
