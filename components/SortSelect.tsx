"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowDownWideNarrow, Check, ChevronDown } from "lucide-react";

/**
 * Custom sort dropdown beside a search box — styled menu (not the native
 * select), checkmark on the selected option, theme-matched colours.
 */
export default function SortSelect<T extends string>({
  value,
  onChange,
  options,
  label = "Sort",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value) ?? options[0];

  // Close on outside tap / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  const choose = (v: T) => {
    onChange(v);
    setOpen(false);
  };

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActive(options.findIndex((o) => o.value === value));
      } else {
        setActive((a) =>
          e.key === "ArrowDown"
            ? Math.min(options.length - 1, a + 1)
            : Math.max(0, a - 1)
        );
      }
    } else if (open && (e.key === "Enter" || e.key === " ") && active >= 0) {
      e.preventDefault();
      choose(options[active].value);
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setActive(options.findIndex((o) => o.value === value));
        }}
        onKeyDown={onButtonKey}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className={`flex items-center gap-2 rounded-full border py-2.5 pl-4 pr-3 text-sm font-medium text-white transition-colors ${
          open
            ? "border-[color:var(--accent2)] bg-[var(--surface-hover)]"
            : "border-transparent bg-[var(--surface-hover)] hover:border-[color:var(--border-strong)]"
        }`}
      >
        <ArrowDownWideNarrow className="h-4 w-4 shrink-0 text-[color:var(--muted)]" />
        <span className="whitespace-nowrap">{selected.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[color:var(--muted)] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-xl border border-[color:var(--border)] bg-[var(--surface-2)] p-1.5 shadow-2xl shadow-black/50"
          style={{ animation: "sort-menu-in 0.16s ease-out" }}
        >
          <li aria-hidden className="px-3 pb-1.5 pt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--muted)]">
            {label}
          </li>
          {options.map((o, i) => {
            const isSel = o.value === value;
            return (
              <li key={o.value} role="option" aria-selected={isSel}>
                <button
                  type="button"
                  onClick={() => choose(o.value)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                    isSel
                      ? "bg-[var(--accent-soft)] font-semibold text-white"
                      : i === active
                        ? "bg-[var(--surface-hover)] text-white"
                        : "text-[color:var(--text-soft)] hover:bg-[var(--surface-hover)] hover:text-white"
                  }`}
                >
                  <span>{o.label}</span>
                  {isSel && <Check className="h-4 w-4 shrink-0" style={{ color: "var(--accent2)" }} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <style>{`@keyframes sort-menu-in{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
