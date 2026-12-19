"use client";

import * as React from "react";
import { AlertCircle, Check, Settings2 } from "lucide-react";

import { mettreAJourSeuilsProduitAction } from "@/app/actions";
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
import { type ReapproSuggestionRecord } from "@/lib/types";

interface Props {
  opened: boolean;
  onClose: () => void;
  product: ReapproSuggestionRecord | null;
  fournisseurs: Array<{ id: number; nom: string }>;
  onSuccess: () => void;
}

export function ConfigSeuilsModal({
  opened,
  onClose,
  product,
  fournisseurs,
  onSuccess,
}: Props) {
  const [stockMin, setStockMin] = React.useState<string>("0");
  const [stockMax, setStockMax] = React.useState<string>("0");
  const [delaiJours, setDelaiJours] = React.useState<string>("1");
  const [fournisseurId, setFournisseurId] = React.useState<string>("none");
  const [conditionnement, setConditionnement] = React.useState<string>("1");
  const [emplacementCode, setEmplacementCode] = React.useState<string>("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!opened || !product) return;
    setStockMin(String(product.stock_minimum ?? 0));
    setStockMax(String(product.stock_maximum ?? 0));
    setDelaiJours(String(product.delai_livraison_jours ?? 1));
    setFournisseurId(
      product.fournisseur_id ? String(product.fournisseur_id) : "none"
    );
    setConditionnement(String(product.conditionnement_achat || 1));
    setEmplacementCode(product.emplacement_code || "");
    setError(null);
  }, [opened, product]);

  const handleSave = async () => {
    if (!product) return;
    const minVal = Math.max(0, parseFloat(stockMin) || 0);
    const maxVal = Math.max(minVal, parseFloat(stockMax) || 0);
    const delaiVal = Math.max(1, parseInt(delaiJours, 10) || 1);
    const colisVal = Math.max(1, parseInt(conditionnement, 10) || 1);

    setLoading(true);
    setError(null);
    try {
      const res = await mettreAJourSeuilsProduitAction(product.produit_id, {
        stock_minimum: minVal,
        stock_maximum: maxVal,
        delai_livraison_jours: delaiVal,
        fournisseur_principal_id:
          fournisseurId !== "none" ? Number(fournisseurId) : null,
        conditionnement_achat: colisVal,
        emplacement_code: emplacementCode.trim(),
      });
      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error || "Erreur lors de la mise à jour.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inattendue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet
      open={opened && Boolean(product)}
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
              <Settings2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Seuils & fournisseur
              </h2>
              <p className="truncate text-xs text-[var(--muted)]">
                {product ? `${product.reference} · ${product.designation}` : ""}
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

          {product ? (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  Actuel
                </div>
                <div className="tabular-nums-lining text-[16px] font-semibold text-[var(--foreground)]">
                  {product.stock_actuel} {product.unite}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  VMJ
                </div>
                <div className="tabular-nums-lining text-[16px] font-semibold text-[var(--foreground)]">
                  {product.vmj > 0 ? product.vmj : 0}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
                <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  ROP
                </div>
                <div className="tabular-nums-lining text-[16px] font-semibold text-[var(--accent)]">
                  {product.rop}
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Stock min (sécurité)
              </label>
              <Input
                type="number"
                min="0"
                value={stockMin}
                onChange={(e) => setStockMin(e.target.value)}
                className="tabular-nums-lining"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Stock max cible
              </label>
              <Input
                type="number"
                min={stockMin}
                value={stockMax}
                onChange={(e) => setStockMax(e.target.value)}
                className="tabular-nums-lining"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Délai fournisseur (j)
              </label>
              <Input
                type="number"
                min="1"
                value={delaiJours}
                onChange={(e) => setDelaiJours(e.target.value)}
                className="tabular-nums-lining"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Colisage d&apos;achat
              </label>
              <Input
                type="number"
                min="1"
                value={conditionnement}
                onChange={(e) => setConditionnement(e.target.value)}
                className="tabular-nums-lining"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Fournisseur principal
            </label>
            <Select value={fournisseurId} onValueChange={setFournisseurId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sélectionner un fournisseur" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Non assigné</SelectItem>
                {fournisseurs.map((f) => (
                  <SelectItem key={f.id} value={String(f.id)}>
                    {f.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Code emplacement WMS
            </label>
            <Input
              value={emplacementCode}
              onChange={(e) => setEmplacementCode(e.target.value)}
              placeholder="Ex : A-01-02-1-A"
              className="font-mono"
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
            onClick={handleSave}
            disabled={loading}
          >
            <Check className="h-3.5 w-3.5" />
            {loading ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
