"use client";

import * as React from "react";
import { AlertCircle, Sparkles, Tag } from "lucide-react";

import { creerLotAction } from "@/app/actions";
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
import { type BranchRecord, type ProductRecord } from "@/lib/types";

type Props = {
  opened: boolean;
  onClose: () => void;
  branches: BranchRecord[];
  products: ProductRecord[];
  onSuccess?: () => void;
};

export function NouveauLotModal({
  opened,
  onClose,
  branches,
  products,
  onSuccess,
}: Props) {
  const [branchId, setBranchId] = React.useState<string>(
    branches.length > 0 ? String(branches[0].id) : ""
  );
  const [produitId, setProduitId] = React.useState<string>("");
  const [numeroLot, setNumeroLot] = React.useState<string>("");
  const [dateFabrication, setDateFabrication] = React.useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [datePeremption, setDatePeremption] = React.useState<string>("");
  const [quantiteInitiale, setQuantiteInitiale] = React.useState<string>("50");
  const [coutUnitaireHt, setCoutUnitaireHt] = React.useState<string>("0");
  const [notes, setNotes] = React.useState<string>("");

  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleProductSelect = (idStr: string) => {
    setProduitId(idStr);
    const p = products.find((prod) => String(prod.id) === idStr);
    if (p) setCoutUnitaireHt(String(Number(p.prix_ht || 0)));
  };

  const handleGenerateLotNumber = () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rand = Math.floor(100 + Math.random() * 900);
    setNumeroLot(`LOT-${dateStr}-${rand}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(quantiteInitiale) || 0;
    if (!branchId) return setError("Sélectionnez un dépôt.");
    if (!produitId) return setError("Choisissez un article.");
    if (!numeroLot.trim()) return setError("Le numéro de lot est requis.");
    if (!datePeremption) return setError("La date DLC / DLUO est requise.");
    if (qty <= 0) return setError("La quantité doit être supérieure à 0.");

    setLoading(true);
    setError(null);
    try {
      const res = await creerLotAction({
        branchId: Number(branchId),
        produitId: Number(produitId),
        numeroLot: numeroLot.trim(),
        dateFabrication: dateFabrication || undefined,
        datePeremption,
        quantiteInitiale: qty,
        coutUnitaireHt: parseFloat(coutUnitaireHt) || 0,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        onClose();
        onSuccess?.();
      } else {
        setError(res.error || "Erreur lors de l'enregistrement du lot.");
      }
    } catch (err: any) {
      setError(err.message || "Erreur de connexion.");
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
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[540px]"
      >
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Nouveau lot & DLC
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Traçabilité de péremption et alerte automatique.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error ? (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Dépôt de stockage *
              </label>
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionner le dépôt" />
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

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Article *
              </label>
              <Select value={produitId} onValueChange={handleProductSelect}>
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
                Numéro de lot *
              </label>
              <div className="flex gap-2">
                <Input
                  value={numeroLot}
                  onChange={(e) => setNumeroLot(e.target.value)}
                  placeholder="Ex : LOT-2026-001"
                  className="font-mono"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleGenerateLotNumber}
                  className="shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Générer
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Date DLC / DLUO *
                </label>
                <Input
                  type="date"
                  value={datePeremption}
                  onChange={(e) => setDatePeremption(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Date de fabrication
                </label>
                <Input
                  type="date"
                  value={dateFabrication}
                  onChange={(e) => setDateFabrication(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Quantité reçue *
                </label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={quantiteInitiale}
                  onChange={(e) => setQuantiteInitiale(e.target.value)}
                  className="tabular-nums-lining"
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Coût unitaire HT (MAD)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={coutUnitaireHt}
                  onChange={(e) => setCoutUnitaireHt(e.target.value)}
                  className="tabular-nums-lining"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Notes / localisation
              </label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex : Palette A3, chambre froide..."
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
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? "Enregistrement..." : "Enregistrer le lot"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
