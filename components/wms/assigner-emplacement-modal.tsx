"use client";

import * as React from "react";
import { Checkbox } from "@mantine/core";
import { AlertCircle, Check, PackagePlus } from "lucide-react";

import { assignerProduitEmplacementAction } from "@/app/actions";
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
import {
  type BranchRecord,
  type EmplacementRecord,
  type ProductRecord,
} from "@/lib/types";

interface Props {
  opened: boolean;
  onClose: () => void;
  products: ProductRecord[];
  emplacements: EmplacementRecord[];
  branches: BranchRecord[];
  currentBranchId?: number;
  onSuccess: () => void;
}

export function AssignerEmplacementModal({
  opened,
  onClose,
  products,
  emplacements,
  branches,
  currentBranchId,
  onSuccess,
}: Props) {
  const [branchId, setBranchId] = React.useState<string>(
    currentBranchId
      ? String(currentBranchId)
      : branches[0]
      ? String(branches[0].id)
      : "1"
  );
  const [produitId, setProduitId] = React.useState<string>("");
  const [emplacementId, setEmplacementId] = React.useState<string>("");
  const [quantite, setQuantite] = React.useState<string>("0");
  const [capaciteMax, setCapaciteMax] = React.useState<string>("100");
  const [estPrincipal, setEstPrincipal] = React.useState<boolean>(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleAssign = async () => {
    if (!produitId || !emplacementId) {
      setError("Sélectionnez un article et un emplacement.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await assignerProduitEmplacementAction({
        branchId: Number(branchId),
        produitId: Number(produitId),
        emplacementId: Number(emplacementId),
        quantite: parseFloat(quantite) || 0,
        capaciteMax: parseFloat(capaciteMax) || 100,
        estPrincipal,
      });

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error || "Erreur lors de l'assignation.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inattendue.");
    } finally {
      setLoading(false);
    }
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
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[480px]"
      >
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
              <PackagePlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Assigner un article
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Liez un produit à un bac pour le picking optimisé.
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {error ? (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {branches.length > 0 ? (
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Dépôt
              </label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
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
          ) : null}

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Article *
            </label>
            <Select value={produitId} onValueChange={setProduitId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choisir un article..." />
              </SelectTrigger>
              <SelectContent className="max-h-[260px]">
                {products.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.ref ? `${p.ref} · ` : ""}
                    {p.designation}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Emplacement / bac *
            </label>
            <Select value={emplacementId} onValueChange={setEmplacementId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choisir un emplacement..." />
              </SelectTrigger>
              <SelectContent className="max-h-[260px]">
                {emplacements.map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>
                    {e.code_emplacement} ({e.zone})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Quantité actuelle
              </label>
              <Input
                type="number"
                min="0"
                value={quantite}
                onChange={(e) => setQuantite(e.target.value)}
                className="tabular-nums-lining"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Capacité max
              </label>
              <Input
                type="number"
                min="1"
                value={capaciteMax}
                onChange={(e) => setCapaciteMax(e.target.value)}
                className="tabular-nums-lining"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3">
            <Checkbox
              size="xs"
              label="Emplacement principal de picking"
              description="Utilisé par défaut sur les bons de livraison et factures."
              checked={estPrincipal}
              onChange={(e) => setEstPrincipal(e.currentTarget.checked)}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-soft)]/70 px-5 py-3.5">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Annuler
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={loading}
            onClick={handleAssign}
          >
            <Check className="h-3.5 w-3.5" />
            {loading ? "Assignation..." : "Assigner"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
