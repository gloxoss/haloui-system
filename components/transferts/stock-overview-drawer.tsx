"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Minus,
  Plus,
  Search,
  Warehouse,
  X,
} from "lucide-react";

import { ajusterStockDepotAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { type BranchRecord, type StockDepotRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  opened: boolean;
  onClose: () => void;
  branches: BranchRecord[];
  allStocks: StockDepotRecord[];
  onStockUpdated?: () => void;
};

export function StockOverviewDrawer({
  opened,
  onClose,
  branches,
  allStocks,
  onStockUpdated,
}: Props) {
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>(
    branches[0] ? String(branches[0].id) : ""
  );
  const [filterMode, setFilterMode] = React.useState<"all" | "low" | "transit">(
    "all"
  );
  const [search, setSearch] = React.useState("");
  const [isPending, startTransition] = React.useTransition();
  const [feedback, setFeedback] = React.useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  // Inline adjust (no nested modal jumping)
  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [editQty, setEditQty] = React.useState<number>(0);
  const [editMotif, setEditMotif] = React.useState(
    "Inventaire tournant / Régularisation"
  );

  const branchStocks = React.useMemo(() => {
    const bid = parseInt(selectedBranchId, 10);
    return allStocks.filter((s) => s.branch_id === bid);
  }, [allStocks, selectedBranchId]);

  const counts = React.useMemo(() => {
    let low = 0;
    let transit = 0;
    let totalDispo = 0;
    let totalTransit = 0;
    for (const s of branchStocks) {
      const q = Number(s.quantite || 0);
      const t = Number(s.quantite_en_transit || 0);
      const seuil = Number(s.seuil_alerte || 5);
      totalDispo += q;
      totalTransit += t;
      if (q <= seuil) low += 1;
      if (t > 0) transit += 1;
    }
    return {
      all: branchStocks.length,
      low,
      transit,
      totalDispo,
      totalTransit,
    };
  }, [branchStocks]);

  const filteredStocks = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return branchStocks.filter((s) => {
      if (filterMode === "low" && Number(s.quantite) > Number(s.seuil_alerte || 5))
        return false;
      if (filterMode === "transit" && Number(s.quantite_en_transit || 0) <= 0)
        return false;
      if (q) {
        return (
          s.produit_ref?.toLowerCase().includes(q) ||
          s.produit_designation?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [branchStocks, filterMode, search]);

  const openInlineEdit = (stock: StockDepotRecord) => {
    if (editingId === stock.id) {
      setEditingId(null);
      return;
    }
    setEditingId(stock.id);
    setEditQty(Number(stock.quantite));
    setEditMotif("Inventaire tournant / Régularisation");
    setFeedback(null);
  };

  const confirmInlineEdit = (stock: StockDepotRecord) => {
    startTransition(async () => {
      const res = await ajusterStockDepotAction(
        stock.branch_id,
        stock.produit_id,
        Math.max(0, editQty),
        editMotif
      );
      if (res.success) {
        setFeedback({
          type: "success",
          message: `${stock.produit_designation} ajusté à ${editQty}.`,
        });
        setEditingId(null);
        onStockUpdated?.();
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Impossible d'ajuster le stock.",
        });
      }
    });
  };

  return (
    <Sheet
      open={opened}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[600px]"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
              <Warehouse className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Stocks par dépôt
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Cliquez sur un article pour l&apos;ajuster directement en ligne.
              </p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="shrink-0 space-y-3 border-b border-[var(--border)] bg-[var(--surface-soft)]/50 px-5 py-3.5">
          {feedback ? (
            <div
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                feedback.type === "error"
                  ? "border-rose-500/25 bg-rose-500/10 text-rose-700"
                  : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                {feedback.type === "error" ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                )}
                {feedback.message}
              </span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="rounded p-0.5 hover:bg-black/5"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
            <Select
              value={selectedBranchId}
              onValueChange={(v) => {
                setSelectedBranchId(v);
                setEditingId(null);
              }}
            >
              <SelectTrigger className="w-full bg-[var(--card)]">
                <SelectValue placeholder="Sélectionner un dépôt" />
              </SelectTrigger>
              <SelectContent>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="clinicos-segmented">
              <button
                type="button"
                data-active={filterMode === "all"}
                onClick={() => setFilterMode("all")}
                className="clinicos-segmented-tab px-2.5"
              >
                Tous ({counts.all})
              </button>
              <button
                type="button"
                data-active={filterMode === "low"}
                onClick={() => setFilterMode("low")}
                className="clinicos-segmented-tab px-2.5"
              >
                Bas ({counts.low})
              </button>
              <button
                type="button"
                data-active={filterMode === "transit"}
                onClick={() => setFilterMode("transit")}
                className="clinicos-segmented-tab px-2.5"
              >
                Transit ({counts.transit})
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 text-[11.5px] text-[var(--muted)]">
            <span className="tabular-nums-lining">
              Stock dispo :{" "}
              <strong className="text-[var(--foreground)]">
                {counts.totalDispo}
              </strong>
            </span>
            <span className="tabular-nums-lining">
              En transit :{" "}
              <strong className="text-[var(--accent)]">
                {counts.totalTransit}
              </strong>
            </span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom ou référence..."
              className="bg-[var(--card)] pl-8 pr-8"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Scrollable List with Health Bar & Inline Adjust */}
        <div className="flex-1 divide-y divide-[var(--border)]/70 overflow-y-auto">
          {filteredStocks.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-[var(--muted)]">
              Aucun article ne correspond à ce filtre.
            </div>
          ) : (
            filteredStocks.map((stock) => {
              const qte = Number(stock.quantite);
              const transit = Number(stock.quantite_en_transit || 0);
              const seuil = Number(stock.seuil_alerte || 5);
              const isLow = qte <= seuil;
              const unit = stock.produit_unite || "u";
              const barPct = Math.min(
                100,
                Math.max(4, Math.round((qte / Math.max(seuil * 4, 20)) * 100))
              );
              const isEditing = editingId === stock.id;

              return (
                <div
                  key={stock.id}
                  className={cn(
                    "px-5 py-3 transition-colors",
                    isEditing
                      ? "bg-[var(--accent)]/[0.04]"
                      : "hover:bg-[var(--surface-soft)]/60"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px] font-medium text-[var(--foreground)]">
                        {stock.produit_designation}
                      </div>
                      <div className="mt-1 flex items-center gap-2.5">
                        <div className="h-1 w-20 overflow-hidden rounded-full bg-[var(--border)]">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              isLow ? "bg-rose-500" : "bg-emerald-500"
                            )}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        {stock.produit_ref ? (
                          <span className="text-[11px] text-[var(--muted)]">
                            {stock.produit_ref}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {transit > 0 ? (
                        <span className="tabular-nums-lining text-[11px] font-medium text-[var(--accent)]">
                          +{transit} transit
                        </span>
                      ) : null}

                      <span
                        className={cn(
                          "tabular-nums-lining text-[13px] font-semibold",
                          isLow ? "text-rose-600" : "text-[var(--foreground)]"
                        )}
                      >
                        {qte}{" "}
                        <span className="text-[11px] font-normal text-[var(--muted)]">
                          {unit}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => openInlineEdit(stock)}
                        title="Ajuster"
                        className={cn(
                          "motion-press inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors",
                          isEditing
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                            : "border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
                        )}
                      >
                        {isEditing ? (
                          <X className="h-3.5 w-3.5" />
                        ) : (
                          <Edit3 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Smooth Inline Adjust Drawer */}
                  <div className="sidebar-accordion" data-open={isEditing}>
                    <div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5">
                        <div className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                          <button
                            type="button"
                            onClick={() => setEditQty((v) => Math.max(0, v - 1))}
                            className="flex h-7 w-7 items-center justify-center rounded hover:bg-[var(--card)]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={editQty}
                            onChange={(e) =>
                              setEditQty(Math.max(0, parseFloat(e.target.value) || 0))
                            }
                            className="tabular-nums-lining h-7 w-14 bg-transparent text-center text-xs font-semibold focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setEditQty((v) => v + 1)}
                            className="flex h-7 w-7 items-center justify-center rounded hover:bg-[var(--card)]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <Input
                          value={editMotif}
                          onChange={(e) => setEditMotif(e.target.value)}
                          placeholder="Motif..."
                          className="h-8 min-w-[140px] flex-1 text-xs"
                        />

                        <Button
                          type="button"
                          variant="primary"
                          onClick={() => confirmInlineEdit(stock)}
                          disabled={isPending || !editMotif.trim()}
                          className="h-8 px-3 text-xs"
                        >
                          {isPending ? "..." : "Sauver"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
