"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function SearchField({
  value,
  onChange,
  placeholder = "Rechercher...",
  shortcut,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  shortcut?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full min-w-[200px]", className)}>
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]"
        strokeWidth={1.75}
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn("pl-8", value || shortcut ? "pr-12" : "pr-3")}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Effacer la recherche"
          className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[var(--muted)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
        >
          <X className="h-3 w-3" strokeWidth={2} />
        </button>
      ) : shortcut ? (
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-[4px] border border-[var(--border)] bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
          {shortcut}
        </kbd>
      ) : null}
    </div>
  );
}

export function FilterBar({
  left,
  right,
  className,
}: {
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">{left}</div>
      {right ? <div className="flex flex-wrap items-center gap-2">{right}</div> : null}
    </div>
  );
}
