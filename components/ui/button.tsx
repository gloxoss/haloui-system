import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "border border-transparent bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.12)] hover:brightness-[1.08] hover:shadow-[0_4px_12px_rgba(15,23,42,0.16)] hover:-translate-y-px active:translate-y-0 active:scale-[0.97]",
  secondary:
    "border border-[var(--border-strong)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]/60 hover:bg-[var(--surface-soft)] hover:-translate-y-px active:translate-y-0 active:scale-[0.97]",
  ghost:
    "border border-transparent bg-transparent text-[var(--muted-strong)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)] active:scale-[0.97]",
  danger:
    "border border-transparent bg-[var(--danger)] text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)] hover:brightness-[1.08] hover:-translate-y-px active:translate-y-0 active:scale-[0.97]",
};

export function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-8.5 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-medium transition-[background-color,border-color,color,filter,transform,box-shadow] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-55",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
