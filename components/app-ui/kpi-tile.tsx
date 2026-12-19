import Link from "next/link";
import { AnimatedValue } from "@/components/app-ui/animated-value";
import { cn } from "@/lib/utils";

export function KpiTile({
  label,
  value,
  meta,
  variant = "default",
  href,
  className,
}: {
  label: string;
  value: string;
  meta?: string;
  variant?: "default" | "featured";
  href?: string;
  className?: string;
}) {
  const isFeatured = variant === "featured";

  const body = (
    <div
      className={cn(
        "flex h-full flex-col justify-between gap-2 rounded-2xl border p-5",
        isFeatured
          ? "border-transparent bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[0_6px_20px_rgba(15,23,42,0.12)]"
          : "haloui-card text-[var(--foreground)]",
        href && "motion-tile",
        href && !isFeatured && "hover:border-[var(--border-strong)]",
        href && isFeatured && "hover:brightness-[1.04]",
        className,
      )}
    >
      <span
        className={cn(
          "text-xs font-medium",
          isFeatured ? "opacity-85" : "text-[var(--muted)]",
        )}
      >
        {label}
      </span>

      <div className="tabular-nums-lining text-2xl font-semibold tracking-[-0.025em] leading-none">
        <bdi dir="ltr">
          <AnimatedValue value={value} />
        </bdi>
      </div>

      {meta ? (
        <span
          className={cn(
            "text-xs",
            isFeatured ? "opacity-80" : "text-[var(--muted)]",
          )}
        >
          {meta}
        </span>
      ) : null}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-2xl">
        {body}
      </Link>
    );
  }

  return body;
}
