"use client";

import * as React from "react";
import { saveBatchRevenueCellsAction } from "@/app/actions";
import { StatusPill } from "@/components/app-ui/status-pill";
import { useTranslation } from "@/lib/i18n";
import { type BranchRecord, type RevenueGridRow } from "@/lib/types";
import { cn, formatCurrency, formatDate, todayIso } from "@/lib/utils";
import { Check, Copy, RefreshCw } from "lucide-react";

export function RevenueGrid({
  month,
  branches,
  table: initialTable,
}: {
  month: string;
  branches: BranchRecord[];
  table: RevenueGridRow[];
}) {
  const { t, locale } = useTranslation();
  void month;

  // Local state for instant, lag-free UI updates
  const [rows, setRows] = React.useState<RevenueGridRow[]>(initialTable);
  const [viewMode, setViewMode] = React.useState<"manual" | "system" | "compare">("manual");
  const [saveStatus, setSaveStatus] = React.useState<"idle" | "saving" | "saved">("idle");
  const pendingUpdates = React.useRef<
    Map<string, { branchId: number; date: string; montant: number }>
  >(new Map());
  const saveTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  // Sync state if props change (e.g. month navigation or server revalidation)
  React.useEffect(() => {
    setRows(initialTable);
  }, [initialTable]);

  // Flush queued cell changes to server
  const flushSaves = React.useCallback(async () => {
    if (pendingUpdates.current.size === 0) return;

    const entries = Array.from(pendingUpdates.current.values());
    pendingUpdates.current.clear();

    setSaveStatus("saving");
    try {
      await saveBatchRevenueCellsAction(entries);
      setSaveStatus("saved");
      setTimeout(() => {
        setSaveStatus((prev) => (prev === "saved" ? "idle" : prev));
      }, 2500);
    } catch {
      setSaveStatus("idle");
    }
  }, []);

  const handleCellChange = (date: string, branchId: number, rawVal: string) => {
    const num = parseFloat(rawVal) || 0;

    // Optimistically update local rows
    setRows((prev) =>
      prev.map((r) => {
        if (r.date !== date) return r;
        const newValues = { ...r.values, [branchId]: num };
        const newTotal = Object.values(newValues).reduce((sum, v) => sum + (Number(v) || 0), 0);
        const newDiff = newTotal - (r.systemTotal || 0);
        return {
          ...r,
          values: newValues,
          total: newTotal,
          diff: newDiff,
        };
      })
    );

    // Queue for debounced save
    const key = `${date}:${branchId}`;
    pendingUpdates.current.set(key, { branchId, date, montant: num });

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      flushSaves();
    }, 800);
  };

  const handleCopyDaySystemSales = (date: string) => {
    const targetRow = rows.find((r) => r.date === date);
    if (!targetRow) return;

    const updates: Array<{ branchId: number; date: string; montant: number }> = [];
    setRows((prev) =>
      prev.map((r) => {
        if (r.date !== date) return r;
        const newValues = { ...r.systemValues };
        const newTotal = Object.values(newValues).reduce((sum, v) => sum + (Number(v) || 0), 0);
        for (const b of branches) {
          updates.push({
            branchId: b.id,
            date,
            montant: newValues[b.id] ?? 0,
          });
        }
        return {
          ...r,
          values: newValues,
          total: newTotal,
          diff: 0,
        };
      })
    );

    for (const u of updates) {
      pendingUpdates.current.set(`${u.date}:${u.branchId}`, u);
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      flushSaves();
    }, 200);
  };

  // Compute column totals dynamically from local state
  const columnTotals = React.useMemo(() => {
    const totals: Record<number, number> = {};
    const systemTotals: Record<number, number> = {};
    let grandTotal = 0;
    let grandSystemTotal = 0;

    for (const b of branches) {
      totals[b.id] = 0;
      systemTotals[b.id] = 0;
    }

    for (const r of rows) {
      grandTotal += r.total || 0;
      grandSystemTotal += r.systemTotal || 0;
      for (const b of branches) {
        totals[b.id] += r.values?.[b.id] || 0;
        systemTotals[b.id] += r.systemValues?.[b.id] || 0;
      }
    }

    return {
      totals,
      systemTotals,
      grandTotal,
      grandSystemTotal,
      grandDiff: grandTotal - grandSystemTotal,
    };
  }, [rows, branches]);

  const today = todayIso();
  const isRtl = locale === "ar";
  const alignNum = isRtl ? "text-left" : "text-right";

  const modes: Array<{ id: "manual" | "system" | "compare"; label: string }> = [
    { id: "manual", label: t.revenueGrid.manualTab },
    { id: "system", label: t.revenueGrid.systemTab },
    { id: "compare", label: t.revenueGrid.compareTab },
  ];

  return (
    <section className="haloui-card motion-enter min-w-0 overflow-hidden p-4 sm:p-5">
      {/* Header with Title, Save Status & Segmented Mode Switcher */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
              {t.revenueGrid.title}
            </h3>
            {saveStatus === "saving" ? (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-0.5 text-[11.5px] font-medium text-sky-700">
                <RefreshCw className="h-3 w-3 animate-spin" />
                {t.revenueGrid.saving}
              </span>
            ) : saveStatus === "saved" ? (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-700">
                <Check className="h-3 w-3" />
                {t.revenueGrid.saved}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{t.revenueGrid.subtitle}</p>
        </div>

        {/* ClinicOS Recessed Segmented Control */}
        <div
          className="clinicos-segmented w-full overflow-x-auto sm:w-auto"
          role="tablist"
          aria-label={t.revenueGrid.title}
        >
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={viewMode === m.id}
              data-active={viewMode === m.id}
              onClick={() => setViewMode(m.id)}
              className="clinicos-segmented-tab flex-1 whitespace-nowrap px-3 sm:flex-none"
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Spreadsheet Ledger */}
      <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
        <table className="w-full min-w-[720px] border-collapse text-[12px]">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
              <th className={cn("w-[122px] px-2.5 py-2.5", isRtl ? "text-right" : "text-left")}>
                {t.revenueGrid.dateCol}
              </th>
              {branches.map((b) => (
                <th key={b.id} className={cn("px-2 py-2.5", alignNum)}>
                  <div className={cn("flex flex-col", isRtl ? "items-start" : "items-end")}>
                    <span className="max-w-[116px] truncate">{b.name}</span>
                    {viewMode === "compare" ? (
                      <span className="mt-0.5 text-[10px] font-normal normal-case tracking-normal text-[var(--muted)]">
                        {t.revenueGrid.compareSubheader}
                      </span>
                    ) : null}
                  </div>
                </th>
              ))}
              <th className={cn("w-[116px] px-2.5 py-2.5", alignNum)}>
                {t.revenueGrid.dayTotalCol}
              </th>
              <th className="w-[44px] px-1.5 py-2.5 text-center">{t.revenueGrid.actionCol}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border)]/70">
            {rows.map((row) => {
              const isToday = row.date === today;

              return (
                <tr
                  key={row.date}
                  className={cn(
                    "transition-colors hover:bg-[var(--surface-soft)]/70",
                    isToday && "bg-[var(--accent)]/[0.045]"
                  )}
                >
                  {/* Date Column */}
                  <td className="px-2.5 py-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "tabular-nums-lining whitespace-nowrap",
                          isToday
                            ? "font-semibold text-[var(--accent)]"
                            : "font-medium text-[var(--foreground)]"
                        )}
                      >
                        {formatDate(row.date)}
                      </span>
                      {isToday ? (
                        <StatusPill tone="info" label={t.revenueGrid.todayBadge} />
                      ) : null}
                    </div>
                  </td>

                  {/* Branch Cells */}
                  {branches.map((branch) => {
                    const manualVal = row.values?.[branch.id] ?? 0;
                    const systemVal = row.systemValues?.[branch.id] ?? 0;
                    const diff = manualVal - systemVal;

                    if (viewMode === "system") {
                      return (
                        <td key={branch.id} className={cn("px-3 py-2", alignNum)}>
                          <span
                            className={cn(
                              "tabular-nums-lining",
                              systemVal > 0
                                ? "font-medium text-[var(--foreground)]"
                                : "text-[var(--muted)]/70"
                            )}
                          >
                            {formatCurrency(systemVal)}
                          </span>
                        </td>
                      );
                    }

                    if (viewMode === "compare") {
                      return (
                        <td key={branch.id} className={cn("px-3 py-2", alignNum)}>
                          <div
                            className={cn(
                              "flex flex-col gap-0.5",
                              isRtl ? "items-start" : "items-end"
                            )}
                          >
                            <span className="tabular-nums-lining font-medium text-[var(--foreground)]">
                              {formatCurrency(manualVal)}
                            </span>
                            <span className="tabular-nums-lining text-[11px] text-[var(--muted)]">
                              {t.revenueGrid.docLabel} {formatCurrency(systemVal)}
                            </span>
                            {systemVal > 0 && manualVal > 0 ? (
                              <span
                                className={cn(
                                  "tabular-nums-lining text-[10.5px] font-medium",
                                  diff >= 0 ? "text-emerald-600" : "text-rose-600"
                                )}
                              >
                                {diff >= 0 ? `+${formatCurrency(diff)}` : formatCurrency(diff)}
                              </span>
                            ) : null}
                          </div>
                        </td>
                      );
                    }

                    // Standard "manual" editable view
                    return (
                      <td key={branch.id} className="px-1.5 py-1.5">
                        <div className={cn("flex", isRtl ? "justify-start" : "justify-end")}>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={manualVal === 0 ? "" : manualVal}
                            onChange={(e) => handleCellChange(row.date, branch.id, e.target.value)}
                            onBlur={flushSaves}
                            placeholder="0.00"
                            aria-label={`${branch.name} ${formatDate(row.date)}`}
                            className={cn(
                              "tabular-nums-lining h-8 w-full max-w-[104px] rounded-md border border-[var(--border)] bg-[var(--card)] px-2 text-[12px] font-medium text-[var(--foreground)] transition-colors placeholder:text-[var(--muted)]/60 hover:border-[var(--accent)]/40 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15",
                              alignNum
                            )}
                          />
                        </div>
                      </td>
                    );
                  })}

                  {/* Day Total */}
                  <td className={cn("px-2.5 py-2", alignNum)}>
                    <div
                      className={cn(
                        "flex flex-col gap-0.5",
                        isRtl ? "items-start" : "items-end"
                      )}
                    >
                      <span className="tabular-nums-lining text-[13px] font-semibold text-[var(--foreground)]">
                        {formatCurrency(viewMode === "system" ? row.systemTotal : row.total)}
                      </span>
                      {viewMode === "compare" && row.systemTotal > 0 ? (
                        <span
                          className={cn(
                            "tabular-nums-lining text-[10.5px] font-medium",
                            row.diff >= 0 ? "text-emerald-600" : "text-rose-600"
                          )}
                        >
                          {t.revenueGrid.diffLabel} {row.diff >= 0 ? "+" : ""}
                          {formatCurrency(row.diff)}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  {/* Quick Copy System Action */}
                  <td className="px-1.5 py-2 text-center">
                    {row.systemTotal > 0 ? (
                      <button
                        type="button"
                        onClick={() => handleCopyDaySystemSales(row.date)}
                        title={t.revenueGrid.copySystemTooltip}
                        aria-label={t.revenueGrid.copySystemTooltip}
                        className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/[0.06] hover:text-[var(--accent)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Totals Footer */}
          <tfoot>
            <tr className="border-t border-[var(--border)] bg-[var(--surface-soft)]">
              <td
                className={cn(
                  "px-2.5 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]",
                  isRtl ? "text-right" : "text-left"
                )}
              >
                {t.revenueGrid.monthTotal}
              </td>
              {branches.map((b) => (
                <td key={b.id} className={cn("px-2 py-3", alignNum)}>
                  <div
                    className={cn("flex flex-col gap-0.5", isRtl ? "items-start" : "items-end")}
                  >
                    <span className="tabular-nums-lining text-[13px] font-semibold text-[var(--foreground)]">
                      {formatCurrency(
                        viewMode === "system"
                          ? columnTotals.systemTotals[b.id]
                          : columnTotals.totals[b.id]
                      )}
                    </span>
                    {viewMode === "compare" ? (
                      <span className="tabular-nums-lining text-[10.5px] text-[var(--muted)]">
                        {t.revenueGrid.docLabel} {formatCurrency(columnTotals.systemTotals[b.id])}
                      </span>
                    ) : null}
                  </div>
                </td>
              ))}
              <td className={cn("px-2.5 py-3", alignNum)}>
                <div className={cn("flex flex-col gap-0.5", isRtl ? "items-start" : "items-end")}>
                  <span className="tabular-nums-lining text-[14px] font-semibold text-[var(--accent)]">
                    {formatCurrency(
                      viewMode === "system"
                        ? columnTotals.grandSystemTotal
                        : columnTotals.grandTotal
                    )}
                  </span>
                  {viewMode === "compare" ? (
                    <span
                      className={cn(
                        "tabular-nums-lining text-[10.5px] font-medium",
                        columnTotals.grandDiff >= 0 ? "text-emerald-600" : "text-rose-600"
                      )}
                    >
                      {t.revenueGrid.diffLabel} {columnTotals.grandDiff >= 0 ? "+" : ""}
                      {formatCurrency(columnTotals.grandDiff)}
                    </span>
                  ) : null}
                </div>
              </td>
              <td className="px-2 py-3" />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
