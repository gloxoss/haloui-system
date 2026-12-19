import * as React from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "secondary"
  | "ghost"
  | "danger"
  | "danger-subtle";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variants: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.12)] hover:brightness-[1.12] active:scale-[0.98]",
  accent:
    "border border-transparent bg-[var(--accent-cobalt,#2563eb)] text-white shadow-[0_1px_2px_rgba(37,99,235,0.2)] hover:brightness-[1.06] active:scale-[0.98]",
  secondary:
    "border border-[var(--border-strong)] bg-[var(--card)] text-[var(--foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:bg-[var(--surface-soft)] hover:border-[#c3c9d3] active:scale-[0.98]",
  ghost:
    "border border-transparent bg-transparent text-[var(--muted-strong)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)] active:scale-[0.98]",
  danger:
    "border border-transparent bg-[var(--danger)] text-white shadow-[0_1px_2px_rgba(220,38,38,0.18)] hover:brightness-[1.06] active:scale-[0.98]",
  "danger-subtle":
    "border border-[var(--border)] bg-[var(--card)] text-[var(--danger)] hover:bg-[var(--danger-soft)] hover:border-rose-200 active:scale-[0.98]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-[12px] rounded-[6px]",
  md: "h-8.5 px-3 text-[12.5px] rounded-[7px]",
  lg: "h-9.5 px-4 text-[13px] rounded-[8px]",
  icon: "h-7 w-7 p-0 rounded-[6px]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium leading-none transition-[background-color,border-color,color,filter,transform,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cobalt,#2563eb)] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
);

Button.displayName = "Button";
