import { cn } from "@/lib/utils";

/**
 * Borderless-outer Mercury / Linear data table.
 * Place inside a Card/Panel or standalone on a white surface.
 */
export function Table({
  className,
  tableClassName,
  children,
  minWidth = 520,
}: {
  className?: string;
  tableClassName?: string;
  children: React.ReactNode;
  minWidth?: number | string;
}) {
  return (
    <div className={cn("w-full min-w-0 overflow-x-auto bg-[var(--card)]", className)}>
      <table
        className={cn("w-full border-collapse text-[13px] tabular-nums-lining", tableClassName)}
        style={{ minWidth: typeof minWidth === "number" ? `${minWidth}px` : minWidth }}
      >
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-start text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
      {children}
    </thead>
  );
}

export function TH({
  children,
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn("whitespace-nowrap px-4 py-2.5 text-start font-medium", className)}
      {...props}
    >
      {children}
    </th>
  );
}

export function TD({
  children,
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "border-b border-[var(--border)]/80 px-4 py-3 align-middle text-[var(--foreground)]",
        className,
      )}
      {...props}
    >
      {children}
    </td>
  );
}

export function TR({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        "transition-colors duration-120 hover:bg-[var(--surface-soft)] last:[&>td]:border-b-0",
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  );
}
