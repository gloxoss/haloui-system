import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const DOT_STYLES: Record<BadgeTone, string> = {
  neutral: "bg-slate-400 shadow-[0_0_0_2.5px_rgba(148,163,184,0.22)]",
  accent: "bg-[var(--accent)] shadow-[0_0_0_2.5px_rgba(15,23,42,0.16)]",
  info: "bg-[#2563eb] shadow-[0_0_0_2.5px_rgba(37,99,235,0.2)]",
  success: "bg-[#10b981] shadow-[0_0_0_2.5px_rgba(16,185,129,0.22)]",
  warning: "bg-[#f59e0b] shadow-[0_0_0_2.5px_rgba(245,158,11,0.22)]",
  danger: "bg-[#ef4444] shadow-[0_0_0_2.5px_rgba(239,68,68,0.22)]",
};

/**
 * Locked Micro-Badge (epioso-visual-ui-craft):
 * 5.5px haloed circular dot inside a 1px hairline white 6px-radius chip.
 */
export function Badge({
  children,
  tone = "neutral",
  dot = true,
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("haloui-micro-badge", className)}>
      {dot ? <span className={cn("haloui-micro-dot", DOT_STYLES[tone])} aria-hidden="true" /> : null}
      <span>{children}</span>
    </span>
  );
}
