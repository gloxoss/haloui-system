"use client";

import * as React from "react";
import { Checkbox } from "@mantine/core";
import { ClipboardCheck, MapPin, Printer, Route } from "lucide-react";

import { StatusPill } from "@/components/app-ui/status-pill";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { type PickingListRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  opened: boolean;
  onClose: () => void;
  pickingList: PickingListRecord | null;
}

export function PickingViewModal({ opened, onClose, pickingList }: Props) {
  const [pickedItems, setPickedItems] = React.useState<Set<number>>(new Set());

  React.useEffect(() => {
    setPickedItems(new Set());
  }, [pickingList?.document_id]);

  const total = pickingList?.items.length || 0;
  const pickedCount = pickedItems.size;
  const progressPct = total > 0 ? Math.round((pickedCount / total) * 100) : 0;
  const allPicked = total > 0 && pickedCount === total;

  const togglePicked = (index: number) => {
    setPickedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <Sheet
      open={opened && Boolean(pickingList)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[640px]"
      >
        {pickingList ? (
          <>
            <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
                  <Route className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                      Picking {pickingList.document_numero}
                    </h2>
                    <StatusPill tone="info" label="Circuit S-Shape" />
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    {pickingList.client_ou_destinataire} ·{" "}
                    {pickingList.depot_source_nom} · {pickingList.date_document}
                  </p>
                </div>
              </div>
            </div>

            <div className="shrink-0 border-b border-[var(--border)] bg-[var(--surface-soft)]/50 px-5 py-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--muted)]">
                  Progression ({pickedCount}/{total} lignes ·{" "}
                  {pickingList.total_articles} unités)
                </span>
                <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                  {progressPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    allPicked ? "bg-emerald-500" : "bg-[var(--accent)]"
                  )}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex-1 divide-y divide-[var(--border)]/70 overflow-y-auto">
              {pickingList.items.map((item, idx) => {
                const isPicked = pickedItems.has(idx);
                const isUnassigned = item.emplacement_code === "NON-ASSIGNE";

                return (
                  <div
                    key={idx}
                    onClick={() => togglePicked(idx)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 px-5 py-3 transition-colors",
                      isPicked
                        ? "bg-emerald-500/[0.04] opacity-70"
                        : "hover:bg-[var(--surface-soft)]/60"
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className={cn(
                          "tabular-nums-lining inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold",
                          isUnassigned
                            ? "bg-[var(--surface-soft)] text-[var(--muted)]"
                            : "bg-[var(--accent)]/12 text-[var(--accent)]"
                        )}
                      >
                        #{item.ordre_picking}
                      </span>

                      <div className="min-w-0">
                        <div
                          className={cn(
                            "truncate text-[12.5px] font-medium text-[var(--foreground)]",
                            isPicked && "line-through"
                          )}
                        >
                          {item.produit_designation}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                          <span className="inline-flex items-center gap-1 font-mono font-medium text-[var(--accent)]">
                            <MapPin className="h-3 w-3" />
                            {item.emplacement_code}
                          </span>
                          <span>{item.produit_ref}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="tabular-nums-lining text-[13px] font-semibold text-[var(--foreground)]">
                        {item.quantite_demandee}{" "}
                        <span className="text-[11px] font-normal text-[var(--muted)]">
                          {item.unite}
                        </span>
                      </span>
                      <Checkbox
                        size="xs"
                        checked={isPicked}
                        onChange={() => {}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-soft)]/70 px-5 py-3.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  window.open(
                    `/print/picking/${pickingList.document_id}`,
                    "_blank"
                  )
                }
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimer
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={onClose}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {allPicked
                  ? "Terminé"
                  : `Fermer (${pickedCount}/${total})`}
              </Button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
