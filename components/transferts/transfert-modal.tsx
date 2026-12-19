"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Minus,
  Plus,
  Search,
  Send,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import {
  expedierStockTransfertAction,
  getBranchStockMapAction,
  saveStockTransfertDraftAction,
} from "@/app/actions";
import { StatusPill } from "@/components/app-ui/status-pill";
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
import { Textarea } from "@/components/ui/textarea";
import {
  type BranchRecord,
  type ProductRecord,
  type StockTransfertRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  opened: boolean;
  onClose: () => void;
  transfertToEdit?: StockTransfertRecord | null;
  branches: BranchRecord[];
  products: ProductRecord[];
  currentBranchId?: number;
  onSuccess?: () => void;
};

type TransfertLineInput = {
  produitId: number;
  ref?: string;
  designation: string;
  unite: string;
  quantiteExpediee: number;
};

export function TransfertModal({
  opened,
  onClose,
  transfertToEdit,
  branches,
  products,
  currentBranchId,
  onSuccess,
}: Props) {
  const [isPending, startTransition] = React.useTransition();
  const [feedback, setFeedback] = React.useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const [sourceBranchId, setSourceBranchId] = React.useState<string>("");
  const [destinationBranchId, setDestinationBranchId] = React.useState<string>("");
  const [dateTransfert, setDateTransfert] = React.useState(
    new Date().toISOString().slice(0, 10)
  );
  const [chauffeurNom, setChauffeurNom] = React.useState("");
  const [vehiculeMatricule, setVehiculeMatricule] = React.useState("");
  const [bonTransportRef, setBonTransportRef] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [showTransport, setShowTransport] = React.useState(false);

  const [lignes, setLignes] = React.useState<TransfertLineInput[]>([]);
  const [sourceStockMap, setSourceStockMap] = React.useState<
    Record<number, number>
  >({});
  const [catalogSearch, setCatalogSearch] = React.useState("");

  React.useEffect(() => {
    if (!opened) return;
    setFeedback(null);
    setCatalogSearch("");
    if (transfertToEdit) {
      setSourceBranchId(String(transfertToEdit.source_branch_id));
      setDestinationBranchId(String(transfertToEdit.destination_branch_id));
      setDateTransfert(
        transfertToEdit.date_transfert || new Date().toISOString().slice(0, 10)
      );
      setChauffeurNom(transfertToEdit.chauffeur_nom || "");
      setVehiculeMatricule(transfertToEdit.vehicule_matricule || "");
      setBonTransportRef(transfertToEdit.bon_transport_ref || "");
      setNotes(transfertToEdit.notes || "");
      setShowTransport(
        Boolean(
          transfertToEdit.chauffeur_nom ||
            transfertToEdit.vehicule_matricule ||
            transfertToEdit.bon_transport_ref
        )
      );
      setLignes(
        (transfertToEdit.lignes || [])
          .filter((l) => l.produit_id != null)
          .map((l) => ({
            produitId: l.produit_id!,
            ref: l.produit_ref || "",
            designation: l.designation,
            unite: l.unite || "u",
            quantiteExpediee: Number(l.quantite_expediee),
          }))
      );
    } else {
      const srcId = currentBranchId || branches[0]?.id;
      const dest = branches.find((b) => b.id !== srcId)?.id;
      setSourceBranchId(String(srcId || ""));
      setDestinationBranchId(dest ? String(dest) : "");
      setDateTransfert(new Date().toISOString().slice(0, 10));
      setChauffeurNom("");
      setVehiculeMatricule("");
      setBonTransportRef("");
      setNotes("");
      setShowTransport(false);
      setLignes([]);
    }
  }, [opened, transfertToEdit, branches, currentBranchId]);

  React.useEffect(() => {
    if (!sourceBranchId) return;
    const bid = parseInt(sourceBranchId, 10);
    if (Number.isNaN(bid)) return;
    getBranchStockMapAction(bid).then((res) => {
      if (res.success) setSourceStockMap(res.stockMap);
    });
  }, [sourceBranchId]);

  // Fast searchable catalog (prioritizes items with stock available)
  const matchingProducts = React.useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!q) return (sourceStockMap[p.id] ?? 0) > 0;
      return (
        p.designation.toLowerCase().includes(q) ||
        (p.ref && p.ref.toLowerCase().includes(q))
      );
    });
    return list
      .sort((a, b) => (sourceStockMap[b.id] ?? 0) - (sourceStockMap[a.id] ?? 0))
      .slice(0, 24);
  }, [products, catalogSearch, sourceStockMap]);

  const handleSwapBranches = () => {
    if (!sourceBranchId || !destinationBranchId) return;
    setSourceBranchId(destinationBranchId);
    setDestinationBranchId(sourceBranchId);
  };

  const handleAddProduct = (prod: ProductRecord) => {
    setLignes((prev) => {
      const idx = prev.findIndex((l) => l.produitId === prod.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          quantiteExpediee: copy[idx].quantiteExpediee + 1,
        };
        return copy;
      }
      return [
        ...prev,
        {
          produitId: prod.id,
          ref: prod.ref || "",
          designation: prod.designation,
          unite: prod.unite || "u",
          quantiteExpediee: 1,
        },
      ];
    });
  };

  const updateLineQty = (produitId: number, qty: number) => {
    const clean = Math.max(1, qty);
    setLignes((prev) =>
      prev.map((l) =>
        l.produitId === produitId ? { ...l, quantiteExpediee: clean } : l
      )
    );
  };

  const removeLine = (produitId: number) => {
    setLignes((prev) => prev.filter((l) => l.produitId !== produitId));
  };

  const totalQuantite = lignes.reduce((sum, l) => sum + l.quantiteExpediee, 0);
  const hasOverStock = lignes.some(
    (l) => l.quantiteExpediee > (sourceStockMap[l.produitId] ?? 0)
  );

  const validate = () => {
    if (!sourceBranchId || !destinationBranchId) {
      setFeedback({
        type: "error",
        message: "Sélectionnez le dépôt source et la destination.",
      });
      return false;
    }
    if (sourceBranchId === destinationBranchId) {
      setFeedback({
        type: "error",
        message: "Les dépôts source et destination doivent être différents.",
      });
      return false;
    }
    if (lignes.length === 0) {
      setFeedback({
        type: "error",
        message: "Ajoutez au moins un article depuis la recherche.",
      });
      return false;
    }
    return true;
  };

  const submitTransfert = (dispatchNow: boolean) => {
    if (!validate()) return;
    startTransition(async () => {
      const saveRes = await saveStockTransfertDraftAction({
        id: transfertToEdit?.id,
        sourceBranchId: parseInt(sourceBranchId, 10),
        destinationBranchId: parseInt(destinationBranchId, 10),
        chauffeurNom,
        vehiculeMatricule,
        bonTransportRef,
        notes,
        dateTransfert,
        lignes: lignes.map((l) => ({
          produitId: l.produitId,
          designation: l.designation,
          unite: l.unite,
          quantiteExpediee: l.quantiteExpediee,
        })),
      });

      if (!saveRes.success || !saveRes.id) {
        setFeedback({
          type: "error",
          message: saveRes.error || "Impossible d'enregistrer le transfert.",
        });
        return;
      }

      if (!dispatchNow) {
        setFeedback({
          type: "success",
          message: "Brouillon enregistré.",
        });
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 350);
        return;
      }

      const expRes = await expedierStockTransfertAction(saveRes.id, {
        chauffeurNom,
        vehiculeMatricule,
        bonTransportRef,
        notes,
      });

      if (expRes.success) {
        setFeedback({
          type: "success",
          message: "Bon expédié et placé en transit.",
        });
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 450);
      } else {
        setFeedback({
          type: "error",
          message: expRes.error || "Échec lors de l'expédition.",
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
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[680px]"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
              <Boxes className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                  {transfertToEdit
                    ? `Bon ${transfertToEdit.numero}`
                    : "Nouveau bon de transfert"}
                </h2>
                <StatusPill tone="info" label="Étape 1 · Expédition" />
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Choisissez l&apos;itinéraire puis touchez les articles à envoyer.
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {feedback ? (
            <div
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                feedback.type === "error"
                  ? "border-rose-500/25 bg-rose-500/10 text-rose-700"
                  : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
              )}
            >
              {feedback.type === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          ) : null}

          {/* Itinéraire with 1-click Swap */}
          <div className="haloui-card p-3.5">
            <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
              <div className="grid gap-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  Dépôt source
                </label>
                <Select value={sourceBranchId} onValueChange={setSourceBranchId}>
                  <SelectTrigger className="w-full bg-[var(--card)]">
                    <SelectValue placeholder="Origine" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <button
                type="button"
                onClick={handleSwapBranches}
                title="Inverser origine et destination"
                className="motion-press mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>

              <div className="grid gap-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  Dépôt arrivée
                </label>
                <Select
                  value={destinationBranchId}
                  onValueChange={setDestinationBranchId}
                >
                  <SelectTrigger className="w-full bg-[var(--card)]">
                    <SelectValue placeholder="Destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches
                      .filter((b) => String(b.id) !== sourceBranchId)
                      .map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Selected Lines */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--foreground)]">
                Panier de transfert ({lignes.length})
              </span>
              {lignes.length > 0 ? (
                <span className="tabular-nums-lining text-xs text-[var(--muted)]">
                  Total :{" "}
                  <strong className="text-[var(--foreground)]">
                    {totalQuantite} pcs
                  </strong>
                </span>
              ) : null}
            </div>

            {lignes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)]/50 px-4 py-6 text-center text-xs text-[var(--muted)]">
                Sélectionnez des articles ci-dessous pour construire votre bon.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]/70 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
                {lignes.map((line) => {
                  const dispo = sourceStockMap[line.produitId] ?? 0;
                  const isOver = line.quantiteExpediee > dispo;
                  return (
                    <div
                      key={line.produitId}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-medium text-[var(--foreground)]">
                          {line.designation}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                          {line.ref ? (
                            <span className="text-[var(--muted)]">
                              {line.ref}
                            </span>
                          ) : null}
                          <span
                            className={cn(
                              "tabular-nums-lining font-medium",
                              isOver
                                ? "text-amber-700"
                                : dispo > 0
                                ? "text-emerald-600"
                                : "text-rose-600"
                            )}
                          >
                            Dispo : {dispo} {line.unite}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateLineQty(
                                line.produitId,
                                line.quantiteExpediee - 1
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--card)]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={line.quantiteExpediee}
                            onChange={(e) =>
                              updateLineQty(
                                line.produitId,
                                parseFloat(e.target.value) || 1
                              )
                            }
                            className={cn(
                              "tabular-nums-lining h-7 w-12 bg-transparent text-center text-xs font-semibold focus:outline-none",
                              isOver && "text-amber-700"
                            )}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateLineQty(
                                line.produitId,
                                line.quantiteExpediee + 1
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--card)]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        {dispo > 0 && line.quantiteExpediee !== dispo ? (
                          <button
                            type="button"
                            onClick={() => updateLineQty(line.produitId, dispo)}
                            className="h-7 rounded-md border border-[var(--border)] px-2 text-[10.5px] font-medium text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
                          >
                            Max
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => removeLine(line.produitId)}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-rose-500/10 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Instant Searchable Article Picker */}
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)]/50 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Ajouter un article (nom ou référence)..."
                className="bg-[var(--card)] pl-8 pr-8"
              />
              {catalogSearch ? (
                <button
                  type="button"
                  onClick={() => setCatalogSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {matchingProducts.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--muted)]">
                Aucun article disponible ne correspond.
              </p>
            ) : (
              <div className="grid max-h-[210px] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                {matchingProducts.map((p) => {
                  const dispo = sourceStockMap[p.id] ?? 0;
                  const added = lignes.find((l) => l.produitId === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleAddProduct(p)}
                      className={cn(
                        "motion-press flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
                        added
                          ? "border-[var(--accent)] bg-[var(--accent)]/[0.06]"
                          : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--accent)]/40"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium text-[var(--foreground)]">
                          {p.designation}
                        </div>
                        <div className="tabular-nums-lining text-[10.5px] text-[var(--muted)]">
                          {p.ref ? `${p.ref} · ` : ""}
                          {dispo} {p.unite || "u"} dispo
                        </div>
                      </div>
                      <span
                        className={cn(
                          "inline-flex h-6 shrink-0 items-center justify-center rounded-md px-1.5 text-[11px] font-semibold",
                          added
                            ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                            : "bg-[var(--surface-soft)] text-[var(--foreground)]"
                        )}
                      >
                        {added ? `×${added.quantiteExpediee}` : "+"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Transport & Notes */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <button
              type="button"
              onClick={() => setShowTransport((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-soft)]/50"
            >
              <span className="inline-flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 text-[var(--muted)]" />
                Transport & instructions (optionnel)
              </span>
              <span className="text-[11px] text-[var(--muted)]">
                {showTransport ? "Masquer" : "Ajouter"}
              </span>
            </button>

            <div className="sidebar-accordion" data-open={showTransport}>
              <div>
                <div className="space-y-3 border-t border-[var(--border)] p-3.5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="grid gap-1">
                      <label className="text-[11px] font-medium text-[var(--muted)]">
                        Chauffeur
                      </label>
                      <Input
                        placeholder="Nom"
                        value={chauffeurNom}
                        onChange={(e) => setChauffeurNom(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-1">
                      <label className="text-[11px] font-medium text-[var(--muted)]">
                        Matricule
                      </label>
                      <Input
                        placeholder="12345-A-26"
                        value={vehiculeMatricule}
                        onChange={(e) => setVehiculeMatricule(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-1">
                      <label className="text-[11px] font-medium text-[var(--muted)]">
                        Réf. transport
                      </label>
                      <Input
                        placeholder="LV-88301"
                        value={bonTransportRef}
                        onChange={(e) => setBonTransportRef(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid gap-1">
                    <label className="text-[11px] font-medium text-[var(--muted)]">
                      Motif / instructions
                    </label>
                    <Textarea
                      rows={2}
                      placeholder="Réapprovisionnement hebdomadaire..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface-soft)]/70 px-6 py-3.5">
          {hasOverStock ? (
            <p className="mb-2 text-[11px] font-medium text-amber-700">
              Attention : certains articles dépassent le stock disponible à la source.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
            >
              Annuler
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => submitTransfert(false)}
                disabled={isPending || lignes.length === 0}
              >
                Brouillon
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => submitTransfert(true)}
                disabled={isPending || lignes.length === 0}
              >
                <Send className="h-3.5 w-3.5" />
                {isPending ? "Envoi..." : `Expédier (${totalQuantite})`}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
