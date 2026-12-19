import { cn } from "@/lib/utils";

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  contentClassName,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  compact?: boolean;
}) {
  return (
    <section className={cn("haloui-card flex min-w-0 flex-col overflow-hidden", className)}>
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]",
          compact ? "px-4 py-3" : "px-5 py-3.5",
        )}
      >
        <div className="min-w-0">
          <h2 className="font-display text-[14.5px] font-semibold tracking-[-0.015em] text-[var(--foreground)]">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">{subtitle}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <div className={cn(compact ? "p-4" : "p-5", contentClassName)}>{children}</div>
    </section>
  );
}
