import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)] px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          {icon}
        </div>
      ) : null}
      <p className="font-display text-[13.5px] font-semibold text-[var(--foreground)]">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-[12px] text-[var(--muted)]">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
