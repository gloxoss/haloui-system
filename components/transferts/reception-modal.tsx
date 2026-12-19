"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Minus,
  PackageCheck,
  Plus,
  Truck,
} from "lucide-react";

import { receptionnerStockTransfertAction } from "@/app/actions";
import { StatusPill } from "@/components/app-ui/status-pill";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { type StockTransfertRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  opened: boolean;
  onClose: () => void;
  transfert: StockTransfertRecord | null;
  onSuccess?: () => void;
};

const MOTIFS_ECART_COMMUNS = [
  { value: "Casse / Avarie transport", label: "Casse / Avarie transport" },
  { value: "Colis manquant au chargement", label: "Colis manquant au chargement" },
  { value: "Produit non conforme / Défectueux", label: "Produit non conforme" },
  { value: "Erreur de comptage / Inventaire", label: "Erreur de comptage" },
  { value: "Autre motif", label: "Autre motif" },
];

export function ReceptionModal({ opened, onClose, transfert, onSuccess }: Props) {
  const [isPending, startTransition] = React.useTransition();
  const [feedback, setFeedback] = React.useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const [receptionMap, setReceptionMap] = React.useState<
    Record<number, { quantiteRecue: number; motifEcart: string }>
  >({});
  const [motifGlobal, setMotifGlobal] = React.useState("");

  const lines = transfert?.lignes || [];

  React.useEffect(() => {
    if (!opened || !transfert) return;
    setFeedback(null);
    setMotifGlobal(transfert.motif_ecart_global || "");
    const initialMap: Record<
      number,
      { quantiteRecue: number; motifEcart: string }
    > = {};
    for (const line of transfert.lignes || []) {
      if (line.id != null) {
        initialMap[line.id] = {
          quantiteRecue: line.quantite_recue
            ? Number(line.quantite_recue)
            : Number(line.quantite_expediee),
          motifEcart: line.motif_ecart || "",
        };
      }
    }
    setReceptionMap(initialMap);
  }, [opened, transfert]);

  const handleFill100Percent = () => {
    const updated: Record<
      number,
      { quantiteRecue: number; motifEcart: string }
    > = {};
    for (const line of lines) {
      if (line.id != null) {
        updated[line.id] = {
          quantiteRecue: Number(line.quantite_expediee),
          motifEcart: "",
        };
      }
    }
    setReceptionMap(updated);
    setFeedback({
      type: "success",
      message: "Toutes les quantités sont alignées sur l'expédition (100%).",
    });
  };

  const handleQuantityChange = (lineId: number, val: number) => {
    const num = Math.max(0, val);
    setReceptionMap((prev) => ({
      ...prev,
      [lineId]: {
        quantiteRecue: num,
        motifEcart: prev[lineId]?.motifEcart || "",
      },
    }));
  };

  const handleMotifChange = (lineId: number, motif: string) => {
    setReceptionMap((prev) => ({
      ...prev,
      [lineId]: {
        quantiteRecue: prev[lineId]?.quantiteRecue ?? 0,
        motifEcart: motif,
      },
    }));
  };

  let totalExpedie = 0;
  let totalRecu = 0;
  let totalEcart = 0;
  let hasNegativeVarianceWithoutMotif = false;

  for (const line of lines) {
    if (line.id == null) continue;
    const exp = Number(line.quantite_expediee);
    const rec = receptionMap[line.id]?.quantiteRecue ?? exp;
    const ecart = rec - exp;
    totalExpedie += exp;
    totalRecu += rec;
    totalEcart += ecart;
    if (ecart < 0 && !receptionMap[line.id]?.motifEcart?.trim()) {
      hasNegativeVarianceWithoutMotif = true;
    }
  }

  const ratioPct =
    totalExpedie > 0
      ? Math.min(100, Math.round((totalRecu / totalExpedie) * 100))
      : 100;

  const handleSubmit = () => {
    if (!transfert) return;
    if (hasNegativeVarianceWithoutMotif) {
      setFeedback({
        type: "error",
        message: "Précisez le motif d'écart pour chaque article manquant.",
      });
      return;
    }

    const payload = lines
      .filter((l) => l.id != null)
      .map((l) => ({
        lineId: l.id!,
        quantiteRecue:
          receptionMap[l.id!]?.quantiteRecue ?? Number(l.quantite_expediee),
        motifEcart: receptionMap[l.id!]?.motifEcart || undefined,
      }));

    startTransition(async () => {
      const res = await receptionnerStockTransfertAction(
        transfert.id,
        payload,
        motifGlobal
      );
      if (res.success) {
        setFeedback({
          type: "success",
          message: `Bon ${transfert.numero} clôturé et stock mis à jour.`,
        });
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 500);
      } else {
        setFeedback({
          type: "error",
          message: res.error || "Impossible d'enregistrer la réception.",
        });
      }
    });
  };

  if (!transfert) return null;

  return (
    <Sheet
      open={opened}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[620px]"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-emerald-600">
              <PackageCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                  Réception {transfert.numero}
                </h2>
                <StatusPill tone="success" label="Étape 2 · Contrôle" />
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
                <span>{transfert.source_branch_name || "Origine"}</span>
                <ArrowRight className="h-3 w-3" />
                <span>{transfert.destination_branch_name || "Arrivée"}</span>
                {transfert.chauffeur_nom ? (
                  <span className="inline-flex items-center gap-1">
                    · <Truck className="h-3 w-3" /> {transfert.chauffeur_nom}
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        </div>

        {/* Reconciliation Strip */}
        <div className="shrink-0 border-b border-[var(--border)] bg-[var(--surface-soft)]/50 px-5 py-3.5">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Expédié
              </div>
              <div className="tabular-nums-lining text-[18px] font-semibold text-[var(--foreground)]">
                {totalExpedie}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Reçu
              </div>
              <div className="tabular-nums-lining text-[18px] font-semibold text-[var(--accent)]">
                {totalRecu}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Écart
              </div>
              <div
                className={cn(
                  "tabular-nums-lining text-[18px] font-semibold",
                  totalEcart < 0
                    ? "text-rose-600"
                    : totalEcart > 0
                    ? "text-sky-600"
                    : "text-emerald-600"
                )}
              >
                {totalEcart > 0 ? `+${totalEcart}` : totalEcart}
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  totalEcart < 0 ? "bg-amber-500" : "bg-emerald-500"
                )}
                style={{ width: `${ratioPct}%` }}
              />
            </div>
            <span className="tabular-nums-lining text-[11px] font-semibold text-[var(--muted)]">
              {ratioPct}%
            </span>
            <Button
              type="button"
              variant="secondary"
              onClick={handleFill100Percent}
              className="h-7 px-2.5 text-[11px]"
            >
              <Check className="h-3 w-3 text-emerald-600" />
              100% conforme
            </Button>
          </div>
        </div>

        {/* Scrollable Articles List */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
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
                <AlertTriangle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          ) : null}

          <div className="divide-y divide-[var(--border)]/70 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
            {lines.map((line) => {
              const lineId = line.id!;
              const qteExp = Number(line.quantite_expediee);
              const qteRec = receptionMap[lineId]?.quantiteRecue ?? qteExp;
              const ecart = qteRec - qteExp;
              const isShortage = ecart < 0;
              const unit = line.unite || "u";

              return (
                <div key={lineId} className="space-y-2 px-3.5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-medium text-[var(--foreground)]">
                        {line.designation}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--muted)]">
                        <span className="tabular-nums-lining">
                          Expédié : {qteExp} {unit}
                        </span>
                        {ecart === 0 ? (
                          <StatusPill tone="success" label="Conforme" />
                        ) : isShortage ? (
                          <StatusPill tone="danger" label={`${ecart} ${unit}`} />
                        ) : (
                          <StatusPill tone="info" label={`+${ecart} ${unit}`} />
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(lineId, qteRec - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--card)]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={qteRec}
                          onChange={(e) =>
                            handleQuantityChange(
                              lineId,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className={cn(
                            "tabular-nums-lining h-7 w-12 bg-transparent text-center text-xs font-semibold focus:outline-none",
                            isShortage && "text-rose-600"
                          )}
                        />
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(lineId, qteRec + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--card)]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      {ecart !== 0 ? (
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(lineId, qteExp)}
                          className="h-7 rounded-md border border-[var(--border)] px-2 text-[10.5px] font-medium text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
                        >
                          Exact
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Full-width shortage motif row */}
                  {isShortage ? (
                    <div className="rounded-lg border border-rose-500/20 bg-rose-500/[0.04] p-2.5">
                      <label className="mb-1 block text-[11px] font-medium text-rose-700">
                        Motif de l&apos;écart ({ecart} {unit}) *
                      </label>
                      <Select
                        value={receptionMap[lineId]?.motifEcart || ""}
                        onValueChange={(val) => handleMotifChange(lineId, val)}
                      >
                        <SelectTrigger className="h-8 w-full bg-[var(--card)] text-xs">
                          <SelectValue placeholder="Sélectionner un motif..." />
                        </SelectTrigger>
                        <SelectContent>
                          {MOTIFS_ECART_COMMUNS.map((m) => (
                            <SelectItem key={m.value} value={m.value}>
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Observations du réceptionnaire
            </label>
            <Textarea
              rows={2}
              placeholder="État de l'emballage, scellé, horaire de livraison..."
              value={motifGlobal}
              onChange={(e) => setMotifGlobal(e.target.value)}
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface-soft)]/70 px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSubmit}
              disabled={isPending}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isPending ? "Validation..." : "Valider la réception"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
