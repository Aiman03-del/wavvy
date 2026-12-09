"use client";

import { ArrowDownWideNarrow, ChevronDown } from "lucide-react";

/** Sort dropdown that sits beside a search box. Native select = works everywhere. */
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
  return (
    <label className="relative flex shrink-0 items-center">
      <ArrowDownWideNarrow className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#a8bed8]" />
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-label={label}
        className="cursor-pointer appearance-none rounded-full border border-transparent bg-[#122f52] py-2.5 pl-10 pr-9 text-sm font-medium text-white hover:border-[#2c4f73] focus:border-[#7fb6d4] focus:outline-none [&>option]:bg-[#0e2438]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#a8bed8]" />
    </label>
  );
}
