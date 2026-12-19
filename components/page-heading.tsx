import { cn } from "@/lib/utils";

export function PageHeading({
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-4 gap-y-3",
        className,
      )}
    >
      <div className="min-w-[260px] flex-1">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--foreground)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-0.5 max-w-2xl text-xs text-[var(--muted)]">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
