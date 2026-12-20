"use client";

import * as React from "react";
import {
  AlertCircle,
  Boxes,
  Layers,
  LayoutGrid,
  Plus,
  ScanBarcode,
} from "lucide-react";

import { creerInventaireSessionAction } from "@/app/actions";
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
import { CATEGORIES_PRODUIT, RAYONS_MAGASIN } from "@/lib/constants";
import { type Branch, type InventaireType } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  opened: boolean;
  onClose: () => void;
  branches: Branch[];
  onSuccess?: () => void;
};

const TYPE_OPTIONS: Array<{
  value: InventaireType;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: "tournant_rayon",
    title: "Par rayon",
    desc: "Comptage rapide d'un rayon précis.",
    icon: LayoutGrid,
  },
  {
    value: "tournant_famille",
    title: "Par famille",
    desc: "Filtré par catégorie produit.",
    icon: Layers,
  },
  {
    value: "general",
    title: "Général",
    desc: "Tout le stock du dépôt.",
    icon: Boxes,
  },
];

export function InventaireSessionModal({
  opened,
  onClose,
  branches,
  onSuccess,
}: Props) {
  const [branchId, setBranchId] = React.useState<string>(
    branches.length > 0 ? String(branches[0].id) : ""
  );
  const [typeInventaire, setTypeInventaire] =
    React.useState<InventaireType>("tournant_rayon");
  const [critereFiltre, setCritereFiltre] = React.useState<string>(
    RAYONS_MAGASIN[0]
  );
  const [titre, setTitre] = React.useState<string>(
    `Inventaire Tournant - ${RAYONS_MAGASIN[0]}`
  );
  const [notes, setNotes] = React.useState<string>("");
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleTypeChange = (t: InventaireType) => {
    setTypeInventaire(t);
    if (t === "general") {
      setCritereFiltre("");
      setTitre("Inventaire Général Complet");
    } else if (t === "tournant_rayon") {
      setCritereFiltre(RAYONS_MAGASIN[0]);
      setTitre(`Inventaire Tournant - ${RAYONS_MAGASIN[0]}`);
    } else if (t === "tournant_famille") {
      setCritereFiltre(CATEGORIES_PRODUIT[0]);
      setTitre(`Inventaire Tournant - ${CATEGORIES_PRODUIT[0]}`);
    }
  };

  const handleCritereChange = (c: string) => {
    setCritereFiltre(c);
    if (c) setTitre(`Inventaire Tournant - ${c}`);
  };

  const handleSubmit = async () => {
    if (!branchId) {
      setError("Sélectionnez un magasin ou dépôt.");
      return;
    }
    if (!titre.trim()) {
      setError("Renseignez un titre pour la session.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await creerInventaireSessionAction({
        branchId: parseInt(branchId, 10),
        titre: titre.trim(),
        typeInventaire,
        critereFiltre: critereFiltre.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (!res.success) {
        setError(res.error || "Impossible de créer la session.");
        setLoading(false);
        return;
      }

      setLoading(false);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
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
        className="flex w-full max-w-[min(520px,100vw)] flex-col gap-0 overflow-hidden bg-[var(--card)] p-0 sm:max-w-[520px]"
        style={{ backgroundColor: "var(--card)" }}
      >
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
              <ScanBarcode className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Nouvelle session d&apos;inventaire
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Le stock théorique sera figé au lancement.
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

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Dépôt à inventorier
            </label>
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Sélectionner le magasin" />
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
              Type de comptage
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {TYPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = typeInventaire === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleTypeChange(opt.value)}
                    className={cn(
                      "motion-press rounded-xl border p-3 text-left transition-colors",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)]/[0.06]"
                        : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--accent)]/40"
                    )}
                  >
                    <Icon
                      className={cn(
                        "mb-1.5 h-4 w-4",
                        active ? "text-[var(--accent)]" : "text-[var(--muted)]"
                      )}
                    />
                    <div className="text-xs font-semibold text-[var(--foreground)]">
                      {opt.title}
                    </div>
                    <div className="mt-0.5 text-[10.5px] leading-snug text-[var(--muted)]">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {typeInventaire === "tournant_rayon" ? (
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Rayon ciblé
              </label>
              <Select
                value={critereFiltre}
                onValueChange={handleCritereChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionner le rayon" />
                </SelectTrigger>
                <SelectContent>
                  {RAYONS_MAGASIN.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {typeInventaire === "tournant_famille" ? (
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Famille / catégorie ciblée
              </label>
              <Select
                value={critereFiltre}
                onValueChange={handleCritereChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Sélectionner la catégorie" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES_PRODUIT.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Titre de la session
            </label>
            <Input
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex : Inventaire Tournant - Rayon Frais"
            />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              Consignes (optionnel)
            </label>
            <Textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex : Vérifier DLC, comptage contradictoire..."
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
            onClick={handleSubmit}
            disabled={loading}
          >
            <Plus className="h-3.5 w-3.5" />
            {loading ? "Création..." : "Lancer la session"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
