"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface RowActionItem {
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "default" | "danger";
  disabled?: boolean;
}

/**
 * Locked 28x28 Lucide 1.75px row icon actions (epioso-visual-ui-craft).
 */
export function RowActions({
  actions,
  className,
}: {
  actions: RowActionItem[];
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center justify-end gap-1", className)}>
      {actions.map((action) => {
        const classes = cn(
          "inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-transparent text-[var(--muted)] transition-colors duration-140 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cobalt,#2563eb)] disabled:pointer-events-none disabled:opacity-40",
          action.tone === "danger"
            ? "hover:border-rose-200 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
            : "hover:border-[var(--border)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]",
        );

        if (action.href && !action.disabled) {
          return (
            <Link
              key={action.label}
              href={action.href}
              title={action.label}
              aria-label={action.label}
              className={classes}
            >
              {action.icon}
            </Link>
          );
        }

        return (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            disabled={action.disabled}
            title={action.label}
            aria-label={action.label}
            className={classes}
          >
            {action.icon}
          </button>
        );
      })}
    </div>
  );
}
