"use client";

import * as React from "react";
import {
  ChevronDown,
  ChevronRight,
  Factory,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Wrench,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { StatusPill, type StatusTone } from "@/components/app-ui/status-pill";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supprimerNomenclatureAction } from "@/app/actions";
import { ORDRE_FABRICATION_STATUT_LABELS } from "@/lib/constants";
import {
  type NomenclatureRecord,
  type NomenclaturesKPIs,
  type OrdreFabricationRecord,
} from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { FicheTechniqueModal } from "./fiche-technique-modal";
import { NouvelOrdreFabricationModal } from "./nouvel-ordre-fabrication-modal";

interface NomenclaturesManagerProps {
  initialKits: NomenclatureRecord[];
  initialOrdres: OrdreFabricationRecord[];
  initialKpis: NomenclaturesKPIs;
  branches: Array<{ id: number; name: string }>;
  allProducts: Array<{
    id: number;
    ref: string;
    designation: string;
    prix_ht: number;
    unite: string;
    nature_produit?: string;
  }>;
  currentBranchId?: number;
}

function getOfStatusTone(statut: string): StatusTone {
  if (statut === "termine") return "success";
  if (statut === "en_cours") return "info";
  if (statut === "annule") return "danger";
  return "neutral";
}

export function NomenclaturesManager({
  initialKits,
  initialOrdres,
  initialKpis,
  branches,
  allProducts,
  currentBranchId,
}: NomenclaturesManagerProps) {
  const [kits, setKits] = React.useState<NomenclatureRecord[]>(initialKits);
  const [ordres] = React.useState<OrdreFabricationRecord[]>(initialOrdres);
  const [kpis] = React.useState<NomenclaturesKPIs>(initialKpis);
  const [activeTab, setActiveTab] = React.useState<"fiches" | "ordres">("fiches");
  const [search, setSearch] = React.useState("");
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>(
    currentBranchId
      ? String(currentBranchId)
      : branches[0]
      ? String(branches[0].id)
      : "1"
  );

  const [ficheModalOpen, setFicheModalOpen] = React.useState(false);
  const [editingKit, setEditingKit] = React.useState<NomenclatureRecord | null>(null);
  const [ofModalOpen, setOfModalOpen] = React.useState(false);
  const [expandedRows, setExpandedRows] = React.useState<Record<number, boolean>>({});

  const toggleRow = (prodId: number) => {
    setExpandedRows((prev) => ({ ...prev, [prodId]: !prev[prodId] }));
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const handleOpenNewFiche = () => {
    setEditingKit(null);
    setFicheModalOpen(true);
  };

  const handleEditFiche = (kit: NomenclatureRecord) => {
    setEditingKit(kit);
    setFicheModalOpen(true);
  };

  const handleLaunchOf = () => {
    setOfModalOpen(true);
  };

  const handleDeleteNomenclature = async (kit: NomenclatureRecord) => {
    if (
      !confirm(
        `Dissoudre la nomenclature de "${kit.produit_designation}" ? Le produit repassera en article simple.`
      )
    ) {
      return;
    }
    await supprimerNomenclatureAction(kit.produit_id);
    setKits((prev) => prev.filter((k) => k.produit_id !== kit.produit_id));
  };

  const filteredKits = React.useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return kits;
    return kits.filter(
      (k) =>
        k.produit_ref.toLowerCase().includes(s) ||
        k.produit_designation.toLowerCase().includes(s) ||
        k.composants.some(
          (c) =>
            c.composant_ref.toLowerCase().includes(s) ||
            c.composant_designation.toLowerCase().includes(s)
        )
    );
  }, [kits, search]);

  const valeurStockKitsDepot = React.useMemo(
    () =>
      kits.reduce(
        (sum, k) =>
          sum + Number(k.stock_physique_kit || 0) * Number(k.prix_vente_ht || 0),
        0
      ),
    [kits]
  );

  const selectedBranchName =
    branches.find((b) => String(b.id) === selectedBranchId)?.name || "Dépôt";

  return (
    <div className="space-y-4">
      <PageHeading
        title="Nomenclatures & Kits"
        description="Fiches techniques, coût de revient et ordres d'assemblage."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={handleRefresh}
              className="motion-press"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Actualiser
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleLaunchOf}
              className="motion-press"
            >
              <Wrench className="h-3.5 w-3.5" />
              Fabrication
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleOpenNewFiche}
              className="motion-press"
            >
              <Plus className="h-3.5 w-3.5" />
              Nouvelle fiche
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          variant="featured"
          label="Valeur stock kits"
          value={`${formatNumber(valeurStockKitsDepot)} DH`}
          meta={`${selectedBranchName} (HT)`}
        />
        <KpiTile
          label="Packs & kits"
          value={`${kits.length}`}
          meta="Fiches techniques actives"
        />
        <KpiTile
          label="Composants liés"
          value={`${kpis.totalComposants}`}
          meta="Matières et pièces intégrées"
        />
        <KpiTile
          label="Ordres d'atelier"
          value={`${ordres.length}`}
          meta="Assemblages exécutés"
        />
      </div>

      {/* Main Panel */}
      <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="clinicos-segmented w-full overflow-x-auto lg:w-auto"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "fiches"}
                data-active={activeTab === "fiches"}
                onClick={() => setActiveTab("fiches")}
                className="clinicos-segmented-tab whitespace-nowrap px-3.5"
              >
                Fiches techniques ({kits.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "ordres"}
                data-active={activeTab === "ordres"}
                onClick={() => setActiveTab("ordres")}
                className="clinicos-segmented-tab whitespace-nowrap px-3.5"
              >
                Ordres de fabrication ({ordres.length})
              </button>
            </div>

            {activeTab === "fiches" ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {branches.length > 1 ? (
                  <Select
                    value={selectedBranchId}
                    onValueChange={setSelectedBranchId}
                  >
                    <SelectTrigger className="w-full sm:w-[210px]">
                      <SelectValue placeholder="Dépôt d'analyse">
                        {selectedBranchName}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {branches.map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}

                <div className="relative w-full sm:w-[250px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Kit, réf. ou composant..."
                    className="pl-8 pr-8"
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
            ) : (
              <Button
                type="button"
                variant="secondary"
                onClick={handleLaunchOf}
                className="motion-press self-start lg:self-auto"
              >
                <Wrench className="h-3.5 w-3.5" />
                Nouvel assemblage
              </Button>
            )}
          </div>

          {activeTab === "fiches" ? (
            filteredKits.length === 0 ? (
              <div className="pt-2">
                <EmptyState
                  icon={<Layers className="h-4.5 w-4.5" />}
                  title="Aucun pack ou kit configuré"
                  description="Créez une fiche technique pour lier des composants à un pack de vente."
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      onClick={handleOpenNewFiche}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Créer une fiche technique
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
                <table className="w-full min-w-[860px] border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                      <th className="w-10 px-3 py-2.5" />
                      <th className="px-3 py-2.5 text-left">Pack / Kit</th>
                      <th className="px-3 py-2.5 text-left">Mode</th>
                      <th className="px-3 py-2.5 text-right">Coût revient</th>
                      <th className="px-3 py-2.5 text-right">Prix vente HT</th>
                      <th className="px-3 py-2.5 text-right">Marge brute</th>
                      <th className="px-3 py-2.5 text-right">Stock rayon</th>
                      <th className="px-3 py-2.5 text-right">Fabricable</th>
                      <th className="px-3.5 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredKits.map((kit) => {
                      const isExpanded = Boolean(expandedRows[kit.produit_id]);
                      const marginPositive = kit.marge_brute_ht >= 0;
                      return (
                        <React.Fragment key={kit.produit_id}>
                          <tr className="transition-colors hover:bg-[var(--surface-soft)]/70">
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => toggleRow(kit.produit_id)}
                                aria-label={
                                  isExpanded
                                    ? "Masquer les composants"
                                    : "Afficher les composants"
                                }
                                className="motion-press inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--muted)] hover:bg-black/[0.04] hover:text-[var(--foreground)]"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </td>

                            <td className="px-3 py-2.5">
                              <div className="font-medium text-[var(--foreground)]">
                                {kit.produit_designation}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--muted)] tabular-nums">
                                <span>{kit.produit_ref}</span>
                                <span>·</span>
                                <span>{kit.nb_composants} composant(s)</span>
                              </div>
                            </td>

                            <td className="px-3 py-2.5">
                              <StatusPill
                                label={
                                  kit.mode_destockage_kit === "composants"
                                    ? "À la commande"
                                    : "Pré-assemblé"
                                }
                                tone={
                                  kit.mode_destockage_kit === "composants"
                                    ? "info"
                                    : "neutral"
                                }
                              />
                            </td>

                            <td className="px-3 py-2.5 text-right tabular-nums text-[var(--foreground)]">
                              {formatNumber(kit.cout_revient_ht)} DH
                            </td>

                            <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[var(--foreground)]">
                              {formatNumber(kit.prix_vente_ht)} DH
                            </td>

                            <td className="px-3 py-2.5 text-right tabular-nums">
                              <span
                                className={cn(
                                  "font-medium",
                                  marginPositive
                                    ? "text-emerald-700"
                                    : "text-rose-700"
                                )}
                              >
                                {formatNumber(kit.marge_brute_ht)} DH
                              </span>
                              <span className="ml-1.5 text-[11px] text-[var(--muted)]">
                                {kit.marge_pourcent}%
                              </span>
                            </td>

                            <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[var(--foreground)]">
                              {kit.stock_physique_kit} u
                            </td>

                            <td className="px-3 py-2.5 text-right">
                              <StatusPill
                                label={`${kit.stock_virtuel_fabricable} u`}
                                tone={
                                  kit.stock_virtuel_fabricable > 0
                                    ? "success"
                                    : "danger"
                                }
                              />
                            </td>

                            <td className="px-3.5 py-2.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  title="Lancer un ordre de fabrication"
                                  onClick={handleLaunchOf}
                                  className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
                                >
                                  <Wrench className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Modifier la fiche technique"
                                  onClick={() => handleEditFiche(kit)}
                                  className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
                                >
                                  <Settings className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Dissoudre la nomenclature"
                                  onClick={() => handleDeleteNomenclature(kit)}
                                  className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded ? (
                            <tr className="bg-[var(--surface-soft)]/50">
                              <td colSpan={9} className="px-10 py-3">
                                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                                  Formule de composition (BOM)
                                </div>
                                <div className="overflow-hidden rounded-md border border-[var(--border)] bg-[var(--card)]">
                                  <table className="w-full border-collapse text-[12px]">
                                    <thead>
                                      <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                                        <th className="px-3 py-2 text-left">
                                          Composant
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                          Qté / u
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                          Perte
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                          Prix achat
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                          Coût ligne
                                        </th>
                                        <th className="px-3 py-2 text-right">
                                          Stock
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border)]">
                                      {kit.composants.map((c) => (
                                        <tr key={c.id}>
                                          <td className="px-3 py-2">
                                            <div className="font-medium text-[var(--foreground)]">
                                              {c.composant_designation}
                                            </div>
                                            <div className="text-[11px] text-[var(--muted)]">
                                              {c.composant_ref}
                                            </div>
                                          </td>
                                          <td className="px-3 py-2 text-right tabular-nums">
                                            {c.quantite} {c.unite}
                                          </td>
                                          <td className="px-3 py-2 text-right tabular-nums text-[var(--muted)]">
                                            {c.taux_perte_pourcent}%
                                          </td>
                                          <td className="px-3 py-2 text-right tabular-nums">
                                            {formatNumber(c.composant_prix_achat_ht)} DH
                                          </td>
                                          <td className="px-3 py-2 text-right font-medium tabular-nums">
                                            {formatNumber(c.cout_ligne_ht)} DH
                                          </td>
                                          <td
                                            className={cn(
                                              "px-3 py-2 text-right font-medium tabular-nums",
                                              c.composant_stock_actuel > 0
                                                ? "text-emerald-700"
                                                : "text-rose-700"
                                            )}
                                          >
                                            {c.composant_stock_actuel} {c.unite}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </td>
                            </tr>
                          ) : null}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : ordres.length === 0 ? (
            <div className="pt-2">
              <EmptyState
                icon={<Factory className="h-4.5 w-4.5" />}
                title="Aucun ordre de fabrication enregistré"
                description="Assemblez des composants en produits finis prêts à la vente."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleLaunchOf}
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Lancer une fabrication
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
              <table className="w-full min-w-[820px] border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                    <th className="px-3.5 py-2.5 text-left">N° ordre</th>
                    <th className="px-3 py-2.5 text-left">Date</th>
                    <th className="px-3 py-2.5 text-left">Opération</th>
                    <th className="px-3 py-2.5 text-left">Pack / Produit</th>
                    <th className="px-3 py-2.5 text-left">Dépôt</th>
                    <th className="px-3 py-2.5 text-right">Qté</th>
                    <th className="px-3 py-2.5 text-right">Coût HT</th>
                    <th className="px-3 py-2.5 text-left">Opérateur</th>
                    <th className="px-3.5 py-2.5 text-left">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {ordres.map((of) => (
                    <tr
                      key={of.id}
                      className="transition-colors hover:bg-[var(--surface-soft)]/70"
                    >
                      <td className="px-3.5 py-2.5 font-medium tabular-nums text-[var(--foreground)]">
                        {of.numero}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-[var(--muted)]">
                        {of.date_ordre}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill
                          label={
                            of.type_operation === "assemblage"
                              ? "Assemblage"
                              : "Désassemblage"
                          }
                          tone={
                            of.type_operation === "assemblage"
                              ? "info"
                              : "warning"
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[var(--foreground)]">
                          {of.produit_designation}
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {of.produit_ref}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[var(--muted-strong)]">
                        {of.branch_nom || "Dépôt principal"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[var(--foreground)]">
                        {of.quantite_realisee} u
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[var(--foreground)]">
                        {formatNumber(of.cout_total_ht)} DH
                      </td>
                      <td className="px-3 py-2.5 text-[var(--muted)]">
                        {of.responsable_nom || "Système"}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <StatusPill
                          label={
                            ORDRE_FABRICATION_STATUT_LABELS[of.statut]?.label ||
                            of.statut
                          }
                          tone={getOfStatusTone(of.statut)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <FicheTechniqueModal
        opened={ficheModalOpen}
        onClose={() => setFicheModalOpen(false)}
        onSuccess={handleRefresh}
        kitProduit={editingKit}
        allProducts={allProducts}
      />

      <NouvelOrdreFabricationModal
        opened={ofModalOpen}
        onClose={() => setOfModalOpen(false)}
        onSuccess={handleRefresh}
        kits={kits}
        branches={branches}
        currentBranchId={Number(selectedBranchId)}
      />
    </div>
  );
}
