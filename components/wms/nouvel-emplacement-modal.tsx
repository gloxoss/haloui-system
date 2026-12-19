"use client";

import * as React from "react";
import { AlertCircle, Check, Grid3X3, MapPin } from "lucide-react";

import {
  creerEmplacementAction,
  genererMatriceEmplacementsAction,
} from "@/app/actions";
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
import { TYPES_EMPLACEMENT_LABELS } from "@/lib/constants";
import { type BranchRecord, type EmplacementType } from "@/lib/types";

interface Props {
  opened: boolean;
  onClose: () => void;
  branches: BranchRecord[];
  currentBranchId?: number;
  onSuccess: () => void;
}

export function NouvelEmplacementModal({
  opened,
  onClose,
  branches,
  currentBranchId,
  onSuccess,
}: Props) {
  const [activeTab, setActiveTab] = React.useState<"single" | "matrix">(
    "single"
  );
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [branchId, setBranchId] = React.useState<string>(
    currentBranchId
      ? String(currentBranchId)
      : branches[0]
      ? String(branches[0].id)
      : "1"
  );
  const [zone, setZone] = React.useState("A");
  const [allee, setAllee] = React.useState("01");
  const [travee, setTravee] = React.useState("01");
  const [niveau, setNiveau] = React.useState("1");
  const [bac, setBac] = React.useState("A");
  const [typeEmp, setTypeEmp] = React.useState<EmplacementType>("picking");
  const [capaciteKg, setCapaciteKg] = React.useState("100");
  const [notes, setNotes] = React.useState("");

  const [matrixZone, setMatrixZone] = React.useState("A");
  const [matrixAllees, setMatrixAllees] = React.useState("01, 02");
  const [matrixNbTravees, setMatrixNbTravees] = React.useState("4");
  const [matrixNbNiveaux, setMatrixNbNiveaux] = React.useState("3");
  const [matrixBacs, setMatrixBacs] = React.useState("A, B");
  const [matrixTypeEmp, setMatrixTypeEmp] =
    React.useState<EmplacementType>("picking");

  const singleCodePreview = `${zone.trim().toUpperCase()}-${allee
    .trim()
    .toUpperCase()
    .padStart(2, "0")}-${travee
    .trim()
    .toUpperCase()
    .padStart(2, "0")}-${niveau.trim().toUpperCase()}-${bac
    .trim()
    .toUpperCase()}`;

  const matrixTotalEstimate = React.useMemo(() => {
    const alleesList = matrixAllees
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
    const bacsList = matrixBacs
      .split(",")
      .map((b) => b.trim())
      .filter(Boolean);
    return (
      alleesList.length *
      (parseInt(matrixNbTravees, 10) || 0) *
      (parseInt(matrixNbNiveaux, 10) || 0) *
      bacsList.length
    );
  }, [matrixAllees, matrixNbTravees, matrixNbNiveaux, matrixBacs]);

  const handleCreateSingle = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await creerEmplacementAction({
        branchId: Number(branchId),
        zone,
        allee,
        travee,
        niveau,
        bac,
        type_emplacement: typeEmp,
        capacite_max_kg: parseFloat(capaciteKg) || 100,
        notes,
      });
      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error || "Erreur lors de la création.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inattendue.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMatrix = async () => {
    const alleesList = matrixAllees
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
    const bacsList = matrixBacs
      .split(",")
      .map((b) => b.trim())
      .filter(Boolean);
    if (alleesList.length === 0 || bacsList.length === 0) {
      setError("Renseignez au moins une allée et un bac.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await genererMatriceEmplacementsAction({
        branchId: Number(branchId),
        zone: matrixZone,
        allees: alleesList,
        nbTravees: parseInt(matrixNbTravees, 10) || 1,
        nbNiveaux: parseInt(matrixNbNiveaux, 10) || 1,
        bacsParNiveau: bacsList,
        type_emplacement: matrixTypeEmp,
        capacite_max_kg: parseFloat(capaciteKg) || 100,
      });
      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setError(res.error || "Erreur lors de la génération.");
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
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[540px]"
      >
        <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                Nouvel emplacement WMS
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Créez un bac unique ou générez toute une rangée.
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="clinicos-segmented flex w-full">
            <button
              type="button"
              data-active={activeTab === "single"}
              onClick={() => setActiveTab("single")}
              className="clinicos-segmented-tab flex-1"
            >
              Emplacement unique
            </button>
            <button
              type="button"
              data-active={activeTab === "matrix"}
              onClick={() => setActiveTab("matrix")}
              className="clinicos-segmented-tab flex-1"
            >
              Générateur matriciel
            </button>
          </div>

          {error ? (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {branches.length > 0 ? (
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Dépôt / entrepôt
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

          {activeTab === "single" ? (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Zone</label>
                  <Input
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    placeholder="A"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Allée</label>
                  <Input
                    value={allee}
                    onChange={(e) => setAllee(e.target.value)}
                    placeholder="01"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Travée</label>
                  <Input
                    value={travee}
                    onChange={(e) => setTravee(e.target.value)}
                    placeholder="01"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Niveau</label>
                  <Input
                    value={niveau}
                    onChange={(e) => setNiveau(e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Bac</label>
                  <Input
                    value={bac}
                    onChange={(e) => setBac(e.target.value)}
                    placeholder="A"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Type</label>
                  <Select
                    value={typeEmp}
                    onValueChange={(v) => setTypeEmp(v as EmplacementType)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TYPES_EMPLACEMENT_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Capacité (kg)</label>
                  <Input
                    type="number"
                    min="1"
                    value={capaciteKg}
                    onChange={(e) => setCapaciteKg(e.target.value)}
                    className="tabular-nums-lining"
                  />
                </div>
              </div>

              <div className="grid gap-1">
                <label className="text-xs font-medium">Notes (optionnel)</label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex : Face au quai de déchargement"
                />
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-2.5">
                <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  Aperçu du code
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[var(--accent)]">
                  {singleCodePreview}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Zone</label>
                  <Input
                    value={matrixZone}
                    onChange={(e) => setMatrixZone(e.target.value)}
                    placeholder="A"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">
                    Allées (virgules)
                  </label>
                  <Input
                    value={matrixAllees}
                    onChange={(e) => setMatrixAllees(e.target.value)}
                    placeholder="01, 02"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">
                    Travées / allée
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="50"
                    value={matrixNbTravees}
                    onChange={(e) => setMatrixNbTravees(e.target.value)}
                    className="tabular-nums-lining"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Niveaux</label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={matrixNbNiveaux}
                    onChange={(e) => setMatrixNbNiveaux(e.target.value)}
                    className="tabular-nums-lining"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">
                    Bacs / niveau
                  </label>
                  <Input
                    value={matrixBacs}
                    onChange={(e) => setMatrixBacs(e.target.value)}
                    placeholder="A, B"
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-xs font-medium">Type</label>
                  <Select
                    value={matrixTypeEmp}
                    onValueChange={(v) =>
                      setMatrixTypeEmp(v as EmplacementType)
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TYPES_EMPLACEMENT_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-2.5">
                <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                  Volume estimé
                </div>
                <div className="tabular-nums-lining mt-0.5 text-base font-semibold text-[var(--accent)]">
                  {matrixTotalEstimate} emplacements
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  Ex : {matrixZone.toUpperCase()}-01-01-1-A ...
                </div>
              </div>
            </>
          )}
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
          {activeTab === "single" ? (
            <Button
              type="button"
              variant="primary"
              disabled={loading}
              onClick={handleCreateSingle}
            >
              <Check className="h-3.5 w-3.5" />
              {loading ? "Création..." : "Créer l'emplacement"}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              disabled={loading || matrixTotalEstimate === 0}
              onClick={handleCreateMatrix}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              {loading
                ? "Génération..."
                : `Générer (${matrixTotalEstimate})`}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
