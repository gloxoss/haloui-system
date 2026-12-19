"use client";

import * as React from "react";
import Link from "next/link";
import { Modal } from "@mantine/core";
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  CheckCheck,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  Printer,
  Search,
  X,
} from "lucide-react";

import {
  alignerLignesTheoriqueAction,
  cloturerInventaireAction,
  enregistrerComptageLigneAction,
  scanCodeBarreInventaireAction,
} from "@/app/actions";
import { StatusPill, type StatusTone } from "@/components/app-ui/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  INVENTAIRE_STATUT_LABELS,
  INVENTAIRE_TYPE_LABELS,
  MOTIFS_ECART_INVENTAIRE,
} from "@/lib/constants";
import {
  type InventaireLigneRecord,
  type InventaireRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  inventaire: InventaireRecord;
  onBack: () => void;
  onRefresh: () => void;
};

function getStatutTone(statut: string): StatusTone {
  if (statut === "cloture") return "success";
  if (statut === "en_cours") return "info";
  if (statut === "annule") return "danger";
  return "neutral";
}

export function InventaireComptageView({
  inventaire,
  onBack,
  onRefresh,
}: Props) {
  const [lignes, setLignes] = React.useState<InventaireLigneRecord[]>(
    inventaire.lignes || []
  );
  const [barcodeInput, setBarcodeInput] = React.useState("");
  const [searchFilter, setSearchFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("tous");
  const [scanMessage, setScanMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [clotureModalOpened, setClotureModalOpened] = React.useState(false);
  const [submittingCloture, setSubmittingCloture] = React.useState(false);

  const barcodeInputRef = React.useRef<HTMLInputElement>(null);

  const isClosed = inventaire.statut === "cloture";
  const isCancelled = inventaire.statut === "annule";
  const isReadOnly = isClosed || isCancelled;

  const totalArticles = lignes.length;
  const articlesComptes = lignes.filter(
    (l) => l.statut_comptage !== "non_compte"
  ).length;
  const progressPercent =
    totalArticles > 0 ? Math.round((articlesComptes / totalArticles) * 100) : 0;

  let totalEcartQte = 0;
  let totalValeurEcartMAD = 0;
  let totalLignesConformes = 0;
  let totalLignesEcarts = 0;

  for (const l of lignes) {
    if (l.statut_comptage !== "non_compte") {
      totalEcartQte += Number(l.ecart_quantite);
      totalValeurEcartMAD += Number(l.valeur_ecart_ht);
      if (l.ecart_quantite === 0) totalLignesConformes++;
      else totalLignesEcarts++;
    }
  }

  const handleBarcodeSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = barcodeInput.trim();
    if (!code || isReadOnly) return;

    try {
      const res = await scanCodeBarreInventaireAction(inventaire.id, code, 1);
      if (res.success && res.line) {
        setScanMessage({ type: "success", text: res.message });
        setLignes((prev) =>
          prev.map((l) => (l.id === res.line?.id ? res.line! : l))
        );
      } else {
        setScanMessage({ type: "error", text: res.message });
      }
      setBarcodeInput("");
      barcodeInputRef.current?.focus();
    } catch (err) {
      setScanMessage({
        type: "error",
        text: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleQuantityChange = async (ligneId: number, raw: number) => {
    if (isReadOnly) return;
    const num = Math.max(0, raw);
    const targetLine = lignes.find((l) => l.id === ligneId);
    if (!targetLine) return;

    const ecart = num - Number(targetLine.stock_theorique);
    const valeur = ecart * Number(targetLine.prix_unitaire_ht);

    setLignes((prev) =>
      prev.map((l) =>
        l.id === ligneId
          ? {
              ...l,
              stock_physique: num,
              ecart_quantite: ecart,
              valeur_ecart_ht: valeur,
              statut_comptage: ecart === 0 ? "conforme" : "ecart",
            }
          : l
      )
    );

    try {
      await enregistrerComptageLigneAction(ligneId, num, targetLine.motif_ecart);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMotifChange = async (ligneId: number, motif: string) => {
    if (isReadOnly) return;
    setLignes((prev) =>
      prev.map((l) => (l.id === ligneId ? { ...l, motif_ecart: motif } : l))
    );
    const target = lignes.find((l) => l.id === ligneId);
    if (target) {
      await enregistrerComptageLigneAction(
        ligneId,
        Number(target.stock_physique),
        motif
      );
    }
  };

  const handleAlignTheorique = async () => {
    if (isReadOnly) return;
    try {
      await alignerLignesTheoriqueAction(inventaire.id, "non_comptes");
      onRefresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : String(err));
    }
  };

  const handleConfirmCloture = async () => {
    setSubmittingCloture(true);
    try {
      const res = await cloturerInventaireAction(inventaire.id);
      if (res.success) {
        setClotureModalOpened(false);
        onRefresh();
      } else {
        window.alert(res.error || "Erreur lors de la clôture.");
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmittingCloture(false);
    }
  };

  const filteredLignes = lignes.filter((l) => {
    if (statusFilter === "non_compte" && l.statut_comptage !== "non_compte")
      return false;
    if (statusFilter === "conforme" && l.statut_comptage !== "conforme")
      return false;
    if (statusFilter === "ecart" && l.statut_comptage !== "ecart") return false;

    if (searchFilter.trim()) {
      const term = searchFilter.toLowerCase();
      return (
        l.designation.toLowerCase().includes(term) ||
        l.ref.toLowerCase().includes(term) ||
        (l.code_barre || "").toLowerCase().includes(term)
      );
    }
    return true;
  });

  const filterTabs = [
    { id: "tous", label: `Tous (${lignes.length})` },
    {
      id: "non_compte",
      label: `À compter (${lignes.filter((l) => l.statut_comptage === "non_compte").length})`,
    },
    { id: "conforme", label: `Conformes (${totalLignesConformes})` },
    { id: "ecart", label: `Écarts (${totalLignesEcarts})` },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour aux sessions
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/print/inventaire/${inventaire.id}`}
            target="_blank"
            className="motion-press inline-flex h-8.5 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
          >
            <Printer className="h-3.5 w-3.5 text-[var(--muted)]" />
            {isClosed ? "Imprimer le PV" : "Fiche de comptage"}
          </Link>

          {!isReadOnly ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={handleAlignTheorique}
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                Aligner non-comptés
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => setClotureModalOpened(true)}
              >
                <Lock className="h-3.5 w-3.5" />
                Clôturer & régulariser
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Header Banner */}
      <section className="haloui-card motion-enter p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums-lining rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                {inventaire.numero}
              </span>
              <StatusPill
                tone={getStatutTone(inventaire.statut)}
                label={
                  INVENTAIRE_STATUT_LABELS[inventaire.statut]?.label ||
                  inventaire.statut
                }
              />
              <span className="text-[11px] text-[var(--muted)]">
                {INVENTAIRE_TYPE_LABELS[inventaire.type_inventaire]?.label ||
                  inventaire.type_inventaire}
              </span>
            </div>

            <h1 className="text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
              {inventaire.titre}
            </h1>

            <p className="text-xs text-[var(--muted)]">
              Dépôt : <strong className="text-[var(--foreground)]">{inventaire.branch_name}</strong> ·
              Début : {inventaire.date_debut}
              {inventaire.critere_filtre ? (
                <> · Périmètre : <strong className="text-[var(--foreground)]">{inventaire.critere_filtre}</strong></>
              ) : null}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Comptés
              </div>
              <div className="tabular-nums-lining text-[16px] font-semibold text-[var(--foreground)]">
                {articlesComptes}/{totalArticles}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Avancement
              </div>
              <div className="tabular-nums-lining text-[16px] font-semibold text-[var(--accent)]">
                {progressPercent}%
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Écart qté
              </div>
              <div
                className={cn(
                  "tabular-nums-lining text-[16px] font-semibold",
                  totalEcartQte < 0
                    ? "text-rose-600"
                    : totalEcartQte > 0
                    ? "text-emerald-600"
                    : "text-[var(--foreground)]"
                )}
              >
                {totalEcartQte > 0 ? `+${totalEcartQte}` : totalEcartQte} pcs
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Impact HT
              </div>
              <div
                className={cn(
                  "tabular-nums-lining text-[16px] font-semibold",
                  totalValeurEcartMAD < 0
                    ? "text-rose-600"
                    : totalValeurEcartMAD > 0
                    ? "text-emerald-600"
                    : "text-[var(--foreground)]"
                )}
              >
                {totalValeurEcartMAD > 0
                  ? `+${totalValeurEcartMAD.toFixed(2)}`
                  : totalValeurEcartMAD.toFixed(2)}{" "}
                DH
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              progressPercent === 100 ? "bg-emerald-500" : "bg-[var(--accent)]"
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </section>

      {/* Clean Barcode Scanner Bar (fixed clipped button!) */}
      {!isReadOnly ? (
        <section className="haloui-card motion-enter p-3.5">
          <form
            onSubmit={handleBarcodeSubmit}
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex flex-1 items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
                <Barcode className="h-4.5 w-4.5" />
              </div>
              <Input
                ref={barcodeInputRef}
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scanner un code-barres ou saisir la référence..."
                autoFocus
                className="max-w-lg flex-1"
              />
              <Button type="submit" variant="primary" className="shrink-0">
                Biper +1
              </Button>
            </div>
            <span className="hidden text-[11.5px] text-[var(--muted)] lg:inline">
              Chaque scan ajoute <strong className="text-[var(--foreground)]">+1</strong> au comptage physique.
            </span>
          </form>

          {scanMessage ? (
            <div
              className={cn(
                "mt-2.5 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                scanMessage.type === "success"
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
                  : "border-rose-500/25 bg-rose-500/10 text-rose-700"
              )}
            >
              <span>{scanMessage.text}</span>
              <button
                type="button"
                onClick={() => setScanMessage(null)}
                className="rounded p-0.5 hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Closed Banner */}
      {isClosed ? (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Session clôturée</strong> le{" "}
            {inventaire.date_cloture?.slice(0, 10)} par{" "}
            {inventaire.cloture_par_nom || "la direction"}. Tous les écarts ont été intégrés au stock.
          </div>
        </div>
      ) : null}

      {/* Filter Bar + Counting Grid */}
      <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="clinicos-segmented w-full overflow-x-auto sm:w-auto">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-active={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className="clinicos-segmented-tab whitespace-nowrap px-3"
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-[260px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
            <Input
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Rechercher article, réf..."
              className="pl-8 pr-8"
            />
            {searchFilter ? (
              <button
                type="button"
                onClick={() => setSearchFilter("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
          <table className="w-full min-w-[780px] border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                <th className="px-3.5 py-2.5 text-left">Article</th>
                <th className="px-3 py-2.5 text-right">Théorique</th>
                <th className="px-3 py-2.5 text-center">Compté</th>
                <th className="px-3 py-2.5 text-center">Écart</th>
                <th className="px-3 py-2.5 text-right">Valeur HT</th>
                <th className="px-3.5 py-2.5 text-left">Motif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/70">
              {filteredLignes.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-xs text-[var(--muted)]"
                  >
                    Aucun article ne correspond aux critères.
                  </td>
                </tr>
              ) : (
                filteredLignes.map((line) => {
                  const lineId = line.id!;
                  const theo = Number(line.stock_theorique);
                  const phys = Number(line.stock_physique);
                  const ecart = Number(line.ecart_quantite);
                  const isNonCompte = line.statut_comptage === "non_compte";
                  const isConforme = line.statut_comptage === "conforme";
                  const isEcart = line.statut_comptage === "ecart";

                  return (
                    <tr
                      key={lineId}
                      className="transition-colors hover:bg-[var(--surface-soft)]/70"
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="font-medium text-[var(--foreground)]">
                          {line.designation}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {line.ref}
                          {line.code_barre ? ` · ${line.code_barre}` : ""}
                        </div>
                      </td>

                      <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right font-medium text-[var(--muted)]">
                        {theo} {line.unite}
                      </td>

                      <td className="px-3 py-2.5 text-center">
                        {isReadOnly ? (
                          <span className="tabular-nums-lining font-semibold">
                            {phys} {line.unite}
                          </span>
                        ) : (
                          <div className="mx-auto inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuantityChange(
                                  lineId,
                                  Math.max(0, (isNonCompte ? 0 : phys) - 1)
                                )
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--card)]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <input
                              type="number"
                              min="0"
                              value={isNonCompte ? "" : phys}
                              placeholder="0"
                              onChange={(e) =>
                                handleQuantityChange(
                                  lineId,
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className={cn(
                                "tabular-nums-lining h-7 w-14 bg-transparent text-center text-xs font-semibold focus:outline-none",
                                isEcart && ecart < 0 && "text-rose-600",
                                isConforme && "text-emerald-600"
                              )}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleQuantityChange(
                                  lineId,
                                  (isNonCompte ? 0 : phys) + 1
                                )
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--card)]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5 text-center">
                        {isNonCompte ? (
                          <StatusPill tone="neutral" label="Non compté" />
                        ) : isConforme ? (
                          <StatusPill tone="success" label="Conforme" />
                        ) : ecart < 0 ? (
                          <StatusPill
                            tone="danger"
                            label={`${ecart} ${line.unite}`}
                          />
                        ) : (
                          <StatusPill
                            tone="info"
                            label={`+${ecart} ${line.unite}`}
                          />
                        )}
                      </td>

                      <td
                        className={cn(
                          "tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right font-medium",
                          isNonCompte
                            ? "text-[var(--muted)]"
                            : ecart < 0
                            ? "text-rose-600"
                            : ecart > 0
                            ? "text-sky-700"
                            : "text-[var(--muted)]"
                        )}
                      >
                        {isNonCompte
                          ? "—"
                          : `${Number(line.valeur_ecart_ht).toFixed(2)} DH`}
                      </td>

                      <td className="px-3.5 py-2.5">
                        {isEcart ? (
                          isReadOnly ? (
                            <span className="text-xs text-[var(--foreground)]">
                              {line.motif_ecart || "Non spécifié"}
                            </span>
                          ) : (
                            <Select
                              value={line.motif_ecart || ""}
                              onValueChange={(val) =>
                                handleMotifChange(lineId, val)
                              }
                            >
                              <SelectTrigger className="h-8 w-[170px] text-xs">
                                <SelectValue placeholder="Motif..." />
                              </SelectTrigger>
                              <SelectContent>
                                {MOTIFS_ECART_INVENTAIRE.map((m) => (
                                  <SelectItem key={m.value} value={m.value}>
                                    {m.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )
                        ) : (
                          <span className="text-xs text-[var(--muted)]">
                            R.A.S.
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Clôture Confirmation Modal */}
      <Modal
        opened={clotureModalOpened}
        onClose={() => setClotureModalOpened(false)}
        centered
        radius="lg"
        overlayProps={{ backgroundOpacity: 0.45, blur: 2 }}
        styles={{
          content: { backgroundColor: "var(--card)" },
          header: { backgroundColor: "var(--card)" },
          body: { backgroundColor: "var(--card)" },
        }}
        title={
          <span className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
            Clôturer l&apos;inventaire
          </span>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Cette action mettra immédiatement à jour le stock de{" "}
              <strong>{inventaire.branch_name}</strong> et enregistrera les écritures d&apos;ajustement.
            </span>
          </div>

          <div className="space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Articles vérifiés</span>
              <span className="tabular-nums-lining font-semibold">
                {articlesComptes} / {totalArticles}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Lignes avec écart</span>
              <span className="tabular-nums-lining font-semibold">
                {totalLignesEcarts}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Écart total</span>
              <span className="tabular-nums-lining font-semibold">
                {totalEcartQte > 0 ? `+${totalEcartQte}` : totalEcartQte} pcs
              </span>
            </div>
            <div className="flex justify-between border-t border-[var(--border)] pt-2">
              <span className="font-medium text-[var(--foreground)]">
                Impact financier net HT
              </span>
              <span
                className={cn(
                  "tabular-nums-lining font-semibold",
                  totalValeurEcartMAD < 0 ? "text-rose-600" : "text-[var(--accent)]"
                )}
              >
                {totalValeurEcartMAD.toFixed(2)} DH
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setClotureModalOpened(false)}
              disabled={submittingCloture}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleConfirmCloture}
              disabled={submittingCloture}
            >
              <Lock className="h-3.5 w-3.5" />
              {submittingCloture ? "Clôture..." : "Confirmer & régulariser"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
