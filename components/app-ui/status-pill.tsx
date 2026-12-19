import { cn } from "@/lib/utils";

export type StatusTone = "success" | "info" | "warning" | "danger" | "neutral";

const TONE_DOT: Record<StatusTone, string> = {
  success: "bg-[#10b981] shadow-[0_0_0_2.5px_rgba(16,185,129,0.22)]",
  info: "bg-[#2563eb] shadow-[0_0_0_2.5px_rgba(37,99,235,0.2)]",
  warning: "bg-[#f59e0b] shadow-[0_0_0_2.5px_rgba(245,158,11,0.22)]",
  danger: "bg-[#ef4444] shadow-[0_0_0_2.5px_rgba(239,68,68,0.22)]",
  neutral: "bg-slate-400 shadow-[0_0_0_2.5px_rgba(148,163,184,0.22)]",
};

/**
 * Locked Micro-Badge (epioso-visual-ui-craft):
 * 5.5px haloed circular dot + 1px solid #EAECEF #FFFFFF 6px-radius chip.
 */
export function StatusPill({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span className={cn("haloui-micro-badge", className)}>
      <span className={cn("haloui-micro-dot", TONE_DOT[tone])} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
