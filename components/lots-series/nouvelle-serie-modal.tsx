"use client";

import * as React from "react";
import { AlertCircle, QrCode, Sparkles } from "lucide-react";

import { creerSerieAction } from "@/app/actions";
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

export function NouvelleSerieModal({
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
  const [numeroSerie, setNumeroSerie] = React.useState<string>("");
  const [documentAchatRef, setDocumentAchatRef] = React.useState<string>("");
  const [garantieFinDate, setGarantieFinDate] = React.useState<string>("");
  const [notes, setNotes] = React.useState<string>("");

  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleGenerateSerial = () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rand = Math.floor(100000 + Math.random() * 900000);
    setNumeroSerie(`SN-${dateStr}-${rand}`);
  };

  const addWarrantyYears = (years: number) => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + years);
    setGarantieFinDate(d.toISOString().slice(0, 10));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) return setError("Sélectionnez un dépôt.");
    if (!produitId) return setError("Choisissez un article.");
    if (!numeroSerie.trim()) return setError("Le numéro de série est requis.");

    setLoading(true);
    setError(null);
    try {
      const res = await creerSerieAction({
        branchId: Number(branchId),
        produitId: Number(produitId),
        numeroSerie: numeroSerie.trim(),
        documentAchatRef: documentAchatRef.trim() || undefined,
        garantieFinDate: garantieFinDate || undefined,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        onClose();
        onSuccess?.();
      } else {
        setError(res.error || "Erreur lors de l'enregistrement.");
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
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Nouveau numéro de série
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Suivi individuel et date de fin de garantie SAV.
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
                Dépôt de rattachement *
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
                Article / appareil *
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
                Numéro de série (S/N) *
              </label>
              <div className="flex gap-2">
                <Input
                  value={numeroSerie}
                  onChange={(e) => setNumeroSerie(e.target.value)}
                  placeholder="Ex : SN-BOSCH-7729103"
                  className="font-mono"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleGenerateSerial}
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
                  Réf. facture fournisseur
                </label>
                <Input
                  value={documentAchatRef}
                  onChange={(e) => setDocumentAchatRef(e.target.value)}
                  placeholder="Ex : FACT-2026-044"
                />
              </div>

              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Fin de garantie
                </label>
                <Input
                  type="date"
                  value={garantieFinDate}
                  onChange={(e) => setGarantieFinDate(e.target.value)}
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => addWarrantyYears(1)}
                    className="rounded-md border border-[var(--border)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
                  >
                    +1 an
                  </button>
                  <button
                    type="button"
                    onClick={() => addWarrantyYears(2)}
                    className="rounded-md border border-[var(--border)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--accent)]"
                  >
                    +2 ans
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Spécifications / notes
              </label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex : Testé conforme en atelier..."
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
              {loading ? "Enregistrement..." : "Enregistrer le S/N"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
