"use client";

/**
 * Toast notifications + confirm / prompt modals for the whole app.
 * Replaces every window.alert / window.confirm / window.prompt:
 *  - toast.success("...") / toast.error("...") / toast.info("...")
 *  - await toast.confirm({ title, message, confirmLabel }) -> boolean
 *  - await toast.prompt({ title, label, initialValue }) -> string | null
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type Toast = { id: number; kind: ToastKind; message: string };

type ConfirmOpts = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};
type PromptOpts = {
  title: string;
  label?: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  inputType?: string;
};

type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
  prompt: (opts: PromptOpts) => Promise<string | null>;
};

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(1);
  const [confirmState, setConfirmState] = useState<
    (ConfirmOpts & { resolve: (v: boolean) => void }) | null
  >(null);
  const [promptState, setPromptState] = useState<
    (PromptOpts & { resolve: (v: string | null) => void }) | null
  >(null);
  const [promptValue, setPromptValue] = useState("");
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);

  const push = useCallback((kind: ToastKind, message: string) => {
    const id = idRef.current++;
    setToasts((t) => [...t.slice(-3), { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 4500 : 3200);
  }, []);

  const api: ToastApi = {
    success: useCallback((m: string) => push("success", m), [push]),
    error: useCallback((m: string) => push("error", m), [push]),
    info: useCallback((m: string) => push("info", m), [push]),
    confirm: useCallback(
      (opts: ConfirmOpts) =>
        new Promise<boolean>((resolve) => setConfirmState({ ...opts, resolve })),
      []
    ),
    prompt: useCallback((opts: PromptOpts) => {
      setPromptValue(opts.initialValue || "");
      return new Promise<string | null>((resolve) =>
        setPromptState({ ...opts, resolve })
      );
    }, []),
  };

  const closeConfirm = (v: boolean) => {
    confirmState?.resolve(v);
    setConfirmState(null);
  };
  const closePrompt = (v: string | null) => {
    promptState?.resolve(v);
    setPromptState(null);
  };

  useEffect(() => {
    if (confirmState) confirmBtnRef.current?.focus();
  }, [confirmState]);
  useEffect(() => {
    if (promptState) {
      promptInputRef.current?.focus();
      promptInputRef.current?.select();
    }
  }, [promptState]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmState) closeConfirm(false);
      else if (promptState) closePrompt(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmState, promptState]);

  const icon = (kind: ToastKind) =>
    kind === "success" ? (
      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
    ) : kind === "error" ? (
      <XCircle className="h-5 w-5 shrink-0 text-rose-300" />
    ) : (
      <Info className="h-5 w-5 shrink-0" style={{ color: "var(--accent2)" }} />
    );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* toasts — bottom centre, above the player */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-28"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className="toast-in pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full border border-[color:var(--border-strong)] bg-[var(--panel)] py-2.5 pl-4 pr-2.5 text-sm font-medium text-white shadow-2xl shadow-black/50"
          >
            {icon(t.kind)}
            <span className="min-w-0">{t.message}</span>
            <button
              onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}
              aria-label="Dismiss"
              className="shrink-0 rounded-full p-1 text-[color:var(--muted)] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* confirm modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[130] grid place-items-center bg-black/70 px-4"
          onClick={() => closeConfirm(false)}
          role="presentation"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={confirmState.title || "Are you sure?"}
            className="toast-in w-full max-w-sm rounded-xl border border-[color:var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl shadow-black/60"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-rose-500/15">
              <AlertTriangle className="h-5 w-5 text-rose-300" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-white">
              {confirmState.title || "Are you sure?"}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--muted)]">
              {confirmState.message}
            </p>
            <div className="mt-6 flex gap-2.5">
              <button
                onClick={() => closeConfirm(false)}
                className="flex-1 rounded-full border border-[color:var(--border-strong)] py-2.5 text-sm font-bold text-white hover:border-[color:var(--accent2)]"
              >
                {confirmState.cancelLabel || "Cancel"}
              </button>
              <button
                ref={confirmBtnRef}
                onClick={() => closeConfirm(true)}
                className={`flex-1 rounded-full py-2.5 text-sm font-bold text-white ${
                  confirmState.danger === false ? "" : "bg-[#e91429] hover:bg-[#c71124]"
                }`}
                style={
                  confirmState.danger === false
                    ? { background: "var(--accent)" }
                    : undefined
                }
              >
                {confirmState.confirmLabel || "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* prompt modal (edit flows) */}
      {promptState && (
        <div
          className="fixed inset-0 z-[130] grid place-items-center bg-black/70 px-4"
          onClick={() => closePrompt(null)}
          role="presentation"
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label={promptState.title}
            className="toast-in w-full max-w-sm rounded-xl border border-[color:var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl shadow-black/60"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              closePrompt(promptValue);
            }}
          >
            <h2 className="text-lg font-bold text-white">{promptState.title}</h2>
            <label className="mt-4 block">
              {promptState.label && (
                <span className="mb-1.5 block text-sm font-bold text-white">
                  {promptState.label}
                </span>
              )}
              <input
                ref={promptInputRef}
                type={promptState.inputType || "text"}
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                placeholder={promptState.placeholder || ""}
                className="w-full rounded-xl border border-[color:var(--border-strong)] bg-[var(--panel-deep)] px-3.5 py-3 text-[15px] text-white placeholder:text-[color:var(--muted-2)] focus:border-[color:var(--accent2)] focus:outline-none"
              />
            </label>
            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => closePrompt(null)}
                className="flex-1 rounded-full border border-[color:var(--border-strong)] py-2.5 text-sm font-bold text-white hover:border-[color:var(--accent2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-full py-2.5 text-sm font-bold text-white"
                style={{ background: "var(--accent)" }}
              >
                {promptState.confirmLabel || "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </ToastContext.Provider>
  );
}
