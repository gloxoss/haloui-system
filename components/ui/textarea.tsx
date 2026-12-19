import * as React from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={error || props["aria-invalid"] || undefined}
      className={cn(
        "min-h-20 w-full rounded-[7px] border bg-[var(--control-bg)] px-2.5 py-2 text-[13px] text-[var(--foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color] duration-140 placeholder:text-[var(--muted)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--background-alt)] disabled:opacity-60",
        error
          ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-2 focus:ring-rose-500/20"
          : "border-[var(--border-strong)] hover:border-[#b9c0cc] focus:border-[var(--accent-cobalt,#2563eb)] focus:ring-2 focus:ring-[var(--ring)]",
        className,
      )}
      {...props}
    />
  ),
);

Textarea.displayName = "Textarea";
