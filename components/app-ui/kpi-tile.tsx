import Link from "next/link";
import { AnimatedValue } from "@/components/app-ui/animated-value";
import { cn } from "@/lib/utils";

export function KpiTile({
  label,
  value,
  meta,
  delta,
  deltaTone = "neutral",
  variant = "default",
  href,
  className,
}: {
  label: string;
  value: string;
  meta?: string;
  delta?: string;
  deltaTone?: "success" | "danger" | "neutral";
  variant?: "default" | "featured";
  href?: string;
  className?: string;
}) {
  const isFeatured = variant === "featured";

  const deltaColor =
    deltaTone === "success"
      ? isFeatured ? "text-emerald-300" : "text-emerald-600"
      : deltaTone === "danger"
        ? isFeatured ? "text-rose-300" : "text-rose-600"
        : isFeatured ? "text-white/75" : "text-[var(--muted)]";

  const body = (
    <div
      className={cn(
        "flex h-full flex-col justify-between gap-2.5 rounded-[12px] border p-4",
        isFeatured
          ? "border-transparent bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_2px_8px_rgba(15,23,42,0.14)]"
          : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        href && "transition-[border-color,box-shadow,transform] duration-150 hover:border-[var(--border-strong)] hover:-translate-y-px",
        href && isFeatured && "hover:brightness-[1.08]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-[12px] font-medium",
            isFeatured ? "text-white/75" : "text-[var(--muted)]",
          )}
        >
          {label}
        </span>
        {delta ? (
          <span className={cn("tabular-nums-lining text-[11px] font-medium", deltaColor)}>
            {delta}
          </span>
        ) : null}
      </div>

      <div className="font-display tabular-nums-lining text-[22px] font-semibold tracking-[-0.025em] leading-none">
        <bdi dir="ltr">
          <AnimatedValue value={value} />
        </bdi>
      </div>

      {meta ? (
        <span
          className={cn(
            "text-[11.5px]",
            isFeatured ? "text-white/70" : "text-[var(--muted)]",
          )}
        >
          {meta}
        </span>
      ) : null}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block h-full rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cobalt,#2563eb)]"
      >
        {body}
      </Link>
    );
  }

  return body;
}
