import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "haloui-card min-w-0 p-[var(--card-padding)]",
        className,
      )}
    >
      {children}
    </section>
  );
}
