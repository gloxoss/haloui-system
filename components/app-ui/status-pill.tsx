import { cn } from "@/lib/utils";

export type StatusTone = "success" | "info" | "warning" | "danger" | "neutral";

const TONE_DOT: Record<StatusTone, string> = {
  success: "bg-emerald-500 ring-emerald-500/20",
  info: "bg-sky-500 ring-sky-500/20",
  warning: "bg-amber-500 ring-amber-500/20",
  danger: "bg-rose-500 ring-rose-500/20",
  neutral: "bg-slate-400 ring-slate-400/20",
};

const TONE_TEXT: Record<StatusTone, string> = {
  success: "text-emerald-700 bg-emerald-500/10 border-emerald-500/20",
  info: "text-sky-700 bg-sky-500/10 border-sky-500/20",
  warning: "text-amber-700 bg-amber-500/10 border-amber-500/20",
  danger: "text-rose-700 bg-rose-500/10 border-rose-500/20",
  neutral: "text-[var(--muted-strong)] bg-[var(--surface-soft)] border-[var(--border)]",
};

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
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium",
        TONE_TEXT[tone],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full ring-2", TONE_DOT[tone])} />
      {label}
    </span>
  );
}
