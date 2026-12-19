"use client";

import * as React from "react";
import { format, isValid, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar as CalendarIcon, X } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function parseIsoSafe(val?: string | null): Date | undefined {
  if (!val) return undefined;
  const parsed = parseISO(val);
  return isValid(parsed) ? parsed : undefined;
}

export function AppDateInput({
  value,
  defaultValue,
  onChange,
  name,
  label,
  placeholder = "jj/mm/aaaa",
  disabled,
  clearable = true,
  required,
  className,
}: {
  value?: string; // Format: YYYY-MM-DD
  defaultValue?: string; // Format: YYYY-MM-DD
  onChange?: (val: string) => void;
  name?: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  required?: boolean;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [internalValue, setInternalValue] = React.useState<string>(() => {
    return value ?? defaultValue ?? "";
  });

  React.useEffect(() => {
    if (value !== undefined) {
      setInternalValue(value || "");
    }
  }, [value]);

  const selectedDate = React.useMemo(() => parseIsoSafe(internalValue), [internalValue]);

  const commit = (next: string) => {
    setInternalValue(next);
    onChange?.(next);
  };

  const handleSelect = (day?: Date) => {
    if (!day) {
      commit("");
      setOpen(false);
      return;
    }
    commit(format(day, "yyyy-MM-dd"));
    setOpen(false);
  };

  const handleClear = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    commit("");
  };

  return (
    <div className={cn("grid gap-1", className)}>
      {label ? (
        <span className="text-[11.5px] font-medium text-[var(--muted-strong)]">
          {label}
          {required ? <span className="ms-0.5 text-[var(--danger)]">*</span> : null}
        </span>
      ) : null}

      {name ? <input type="hidden" name={name} value={internalValue} required={required} /> : null}

      <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "flex h-8.5 w-full items-center justify-between gap-2 rounded-[7px] border border-[var(--border-strong)] bg-[var(--control-bg)] px-2.5 text-[12.5px] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color] duration-140 hover:border-[#b9c0cc] hover:bg-[var(--surface-soft)] focus-visible:border-[var(--accent-cobalt,#2563eb)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:bg-[var(--background-alt)] disabled:opacity-60",
              selectedDate ? "font-medium text-[var(--foreground)]" : "font-normal text-[var(--muted)]",
            )}
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <CalendarIcon
                size={13.5}
                strokeWidth={1.75}
                className="shrink-0 text-[var(--muted)]"
              />
              <span className="tabular-nums-lining truncate">
                {selectedDate ? format(selectedDate, "dd/MM/yyyy") : placeholder}
              </span>
            </span>

            {clearable && selectedDate && !disabled ? (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Effacer la date"
                onClick={handleClear}
                className="inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded text-[var(--muted)] transition-colors hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
              >
                <X size={12} strokeWidth={2} />
              </span>
            ) : null}
          </button>
        </PopoverTrigger>

        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            defaultMonth={selectedDate}
            onSelect={handleSelect}
            locale={fr}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
