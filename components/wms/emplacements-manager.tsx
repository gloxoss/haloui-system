"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Grid3X3,
  MapPin,
  Package,
  PackagePlus,
  Plus,
  Printer,
  RefreshCw,
  Route,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  genererPickingListAction,
  getWmsKPIsAction,
  listEmplacementsAction,
  listProduitsEmplacementsAction,
  retirerProduitEmplacementAction,
} from "@/app/actions";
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
import { TYPES_EMPLACEMENT_LABELS } from "@/lib/constants";
import {
  type BranchRecord,
  type EmplacementRecord,
  type EmplacementType,
  type PickingListRecord,
  type ProductRecord,
  type ProduitEmplacementRecord,
  type WmsKPIs,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { AssignerEmplacementModal } from "./assigner-emplacement-modal";
import { NouvelEmplacementModal } from "./nouvel-emplacement-modal";
import { PickingViewModal } from "./picking-view-modal";

interface Props {
  initialEmplacements: EmplacementRecord[];
  initialProduitsEmplacements: ProduitEmplacementRecord[];
  initialKPIs: WmsKPIs;
  products: ProductRecord[];
  branches: BranchRecord[];
  currentBranchId?: number;
  recentDocuments: Array<{
    id: number;
    type: "bl" | "bs" | "bc" | "bt";
    numero: number;
    date: string;
    client_nom?: string;
    fournisseur_nom?: string;
    total_lignes: number;
  }>;
}

function getTypeTone(type: string): StatusTone {
  if (type === "picking") return "info";
  if (type === "reserve") return "success";
  if (type === "quarantaine") return "danger";
  return "neutral";
}

export function EmplacementsManager({
  initialEmplacements,
  initialProduitsEmplacements,
  initialKPIs,
  products,
  branches,
  currentBranchId,
  recentDocuments,
}: Props) {
  const [isPending, startTransition] = React.useTransition();
  const [activeTab, setActiveTab] = React.useState<
    "emplacements" | "assignations" | "picking"
  >("emplacements");

  const [emplacements, setEmplacements] =
    React.useState<EmplacementRecord[]>(initialEmplacements);
  const [produitsEmplacements, setProduitsEmplacements] = React.useState<
    ProduitEmplacementRecord[]
  >(initialProduitsEmplacements);
  const [kpis, setKpis] = React.useState<WmsKPIs>(initialKPIs);
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>(
    currentBranchId ? String(currentBranchId) : "all"
  );

  const [zoneFilter, setZoneFilter] = React.useState<string>("all");
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [searchEmp, setSearchEmp] = React.useState<string>("");
  const [searchProd, setSearchProd] = React.useState<string>("");

  const [newEmpOpened, setNewEmpOpened] = React.useState(false);
  const [assignOpened, setAssignOpened] = React.useState(false);
  const [activePickingList, setActivePickingList] =
    React.useState<PickingListRecord | null>(null);

  const [bannerMessage, setBannerMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const reloadData = (branch = selectedBranchId) => {
    startTransition(async () => {
      const bId = branch === "all" ? undefined : Number(branch);
      const resKpis = await getWmsKPIsAction({ branchId: bId });
      if (resKpis.success) setKpis(resKpis.kpis);

      const resEmp = await listEmplacementsAction({
        branchId: bId,
        zone: zoneFilter === "all" ? undefined : zoneFilter,
        type:
          typeFilter === "all" ? undefined : (typeFilter as EmplacementType),
        search: searchEmp || undefined,
      });
      if (resEmp.success) setEmplacements(resEmp.emplacements);

      const resPE = await listProduitsEmplacementsAction({
        branchId: bId,
        search: searchProd || undefined,
      });
      if (resPE.success) setProduitsEmplacements(resPE.list);
    });
  };

  const filteredEmplacements = React.useMemo(() => {
    return emplacements.filter((e) => {
      if (zoneFilter !== "all" && e.zone !== zoneFilter) return false;
      if (typeFilter !== "all" && e.type_emplacement !== typeFilter)
        return false;
      if (searchEmp.trim()) {
        const q = searchEmp.toLowerCase();
        if (
          !e.code_emplacement.toLowerCase().includes(q) &&
          !(e.zone || "").toLowerCase().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [emplacements, zoneFilter, typeFilter, searchEmp]);

  const filteredProduitsEmplacements = React.useMemo(() => {
    return produitsEmplacements.filter((pe) => {
      if (!searchProd.trim()) return true;
      const q = searchProd.toLowerCase();
      return (
        (pe.produit_designation || "").toLowerCase().includes(q) ||
        (pe.produit_ref || "").toLowerCase().includes(q) ||
        pe.emplacement_code.toLowerCase().includes(q)
      );
    });
  }, [produitsEmplacements, searchProd]);

  const zonesDisponibles = React.useMemo(() => {
    const set = new Set<string>();
    emplacements.forEach((e) => {
      if (e.zone) set.add(e.zone);
    });
    return Array.from(set).sort();
  }, [emplacements]);

  const handleRetirerAssignation = (peId: number) => {
    if (!window.confirm("Retirer cet article de son emplacement ?")) return;
    startTransition(async () => {
      const res = await retirerProduitEmplacementAction(peId);
      if (res.success) {
        setBannerMessage({
          type: "success",
          text: "Article retiré de l'emplacement.",
        });
        reloadData();
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Erreur lors du retrait.",
        });
      }
    });
  };

  const handleOpenPicking = (docId: number) => {
    startTransition(async () => {
      const res = await genererPickingListAction(docId);
      if (res.success && res.pickingList) {
        setActivePickingList(res.pickingList);
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Impossible de générer la picking list.",
        });
      }
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
      <PageHeading
        title="Emplacements WMS & Picking"
        description="Cartographie par zone, allée, travée, niveau, bac et circuit de picking optimisé."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => reloadData()}
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isPending && "animate-spin")}
              />
              Actualiser
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAssignOpened(true)}
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Assigner un article
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => setNewEmpOpened(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Nouvel emplacement
            </Button>
          </div>
        }
      />

      {bannerMessage ? (
        <div
          className={cn(
            "motion-enter flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium",
            bannerMessage.type === "error"
              ? "border-rose-500/25 bg-rose-500/10 text-rose-700"
              : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
          )}
        >
          <span className="inline-flex items-center gap-2">
            {bannerMessage.type === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            {bannerMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="rounded p-0.5 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          variant="featured"
          label="Taux d'occupation"
          value={`${kpis.tauxOccupation}%`}
          meta={`${kpis.emplacementsOccupes} occupé(s)`}
        />
        <KpiTile
          label="Total emplacements"
          value={`${kpis.totalEmplacements}`}
          meta="Bacs & racks configurés"
        />
        <KpiTile
          label="Disponibles"
          value={`${kpis.emplacementsVides}`}
          meta="Prêts à accueillir du stock"
        />
        <KpiTile
          label="Articles localisés"
          value={`${kpis.totalProduitsCartographies}`}
          meta="Produits cartographiés"
        />
      </div>

      {/* Tabs Switcher */}
      <div className="clinicos-segmented inline-flex flex-wrap">
        <button
          type="button"
          data-active={activeTab === "emplacements"}
          onClick={() => setActiveTab("emplacements")}
          className="clinicos-segmented-tab px-3.5"
        >
          <span className="inline-flex items-center gap-1.5">
            <Grid3X3 className="h-3.5 w-3.5" />
            Bacs & racks ({emplacements.length})
          </span>
        </button>
        <button
          type="button"
          data-active={activeTab === "assignations"}
          onClick={() => setActiveTab("assignations")}
          className="clinicos-segmented-tab px-3.5"
        >
          <span className="inline-flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5" />
            Articles & bacs ({produitsEmplacements.length})
          </span>
        </button>
        <button
          type="button"
          data-active={activeTab === "picking"}
          onClick={() => setActiveTab("picking")}
          className="clinicos-segmented-tab px-3.5"
        >
          <span className="inline-flex items-center gap-1.5">
            <Route className="h-3.5 w-3.5" />
            Picking list ({recentDocuments.length})
          </span>
        </button>
      </div>

      {/* TAB 1: EMPLACEMENTS */}
      {activeTab === "emplacements" ? (
        <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-[230px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  <Input
                    value={searchEmp}
                    onChange={(e) => setSearchEmp(e.target.value)}
                    placeholder="Rechercher code ou zone..."
                    className="pl-8 pr-8"
                  />
                  {searchEmp ? (
                    <button
                      type="button"
                      onClick={() => setSearchEmp("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                <Select value={zoneFilter} onValueChange={setZoneFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Toutes les zones" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les zones</SelectItem>
                    {zonesDisponibles.map((z) => (
                      <SelectItem key={z} value={z}>
                        {z}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Tous types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous types</SelectItem>
                    {Object.entries(TYPES_EMPLACEMENT_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {branches.length > 0 ? (
                <Select
                  value={selectedBranchId}
                  onValueChange={(val) => {
                    setSelectedBranchId(val);
                    reloadData(val);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[210px]">
                    <SelectValue placeholder="Tous les dépôts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les dépôts</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
            </div>

            {filteredEmplacements.length === 0 ? (
              <div className="pt-2">
                <EmptyState
                  icon={<Grid3X3 className="h-4.5 w-4.5" />}
                  title="Aucun emplacement trouvé"
                  description="Créez un emplacement unique ou générez une matrice complète."
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setNewEmpOpened(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Nouvel emplacement
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
                <table className="w-full min-w-[860px] border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                      <th className="px-3.5 py-2.5 text-left">Code</th>
                      <th className="px-3 py-2.5 text-left">Zone</th>
                      <th className="px-2.5 py-2.5 text-center">Allée</th>
                      <th className="px-2.5 py-2.5 text-center">Travée</th>
                      <th className="px-2.5 py-2.5 text-center">Niv.</th>
                      <th className="px-2.5 py-2.5 text-center">Bac</th>
                      <th className="px-3 py-2.5 text-left">Type</th>
                      <th className="px-3 py-2.5 text-right">Capacité</th>
                      <th className="px-3 py-2.5 text-right">Articles</th>
                      <th className="px-3.5 py-2.5 text-center">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/70">
                    {filteredEmplacements.map((e) => {
                      const typeConf = TYPES_EMPLACEMENT_LABELS[
                        e.type_emplacement
                      ] || { label: e.type_emplacement };
                      const count = Number(e.nb_articles_assignes || 0);

                      return (
                        <tr
                          key={e.id}
                          className="transition-colors hover:bg-[var(--surface-soft)]/70"
                        >
                          <td className="whitespace-nowrap px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-[var(--accent)]">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {e.code_emplacement}
                            </span>
                          </td>
                          <td className="max-w-[200px] truncate px-3 py-2.5 text-[var(--foreground)]">
                            {e.zone}
                          </td>
                          <td className="tabular-nums-lining px-2.5 py-2.5 text-center font-medium">
                            {e.allee}
                          </td>
                          <td className="tabular-nums-lining px-2.5 py-2.5 text-center text-[var(--muted)]">
                            {e.travee}
                          </td>
                          <td className="tabular-nums-lining px-2.5 py-2.5 text-center text-[var(--muted)]">
                            {e.niveau}
                          </td>
                          <td className="px-2.5 py-2.5 text-center">
                            <span className="inline-flex min-w-[26px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-soft)] px-1.5 py-0.5 font-mono text-[11px] font-medium">
                              {e.bac}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusPill
                              tone={getTypeTone(e.type_emplacement)}
                              label={typeConf.label}
                            />
                          </td>
                          <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right text-[var(--muted)]">
                            {e.capacite_max_kg} kg
                          </td>
                          <td className="tabular-nums-lining px-3 py-2.5 text-right">
                            <span
                              className={cn(
                                "font-semibold",
                                count > 0
                                  ? "text-emerald-600"
                                  : "text-[var(--muted)]"
                              )}
                            >
                              {count}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-center">
                            <StatusPill
                              tone={e.statut === "actif" ? "success" : "danger"}
                              label={e.statut === "actif" ? "Actif" : "Inactif"}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* TAB 2: ASSIGNATIONS */}
      {activeTab === "assignations" ? (
        <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative w-full sm:w-[300px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                <Input
                  value={searchProd}
                  onChange={(e) => setSearchProd(e.target.value)}
                  placeholder="Filtrer par article, réf, code bac..."
                  className="pl-8 pr-8"
                />
                {searchProd ? (
                  <button
                    type="button"
                    onClick={() => setSearchProd("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={() => setAssignOpened(true)}
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Nouvelle assignation
              </Button>
            </div>

            {filteredProduitsEmplacements.length === 0 ? (
              <div className="pt-2">
                <EmptyState
                  icon={<Package className="h-4.5 w-4.5" />}
                  title="Aucun article assigné"
                  description="Associez vos articles à leurs bacs pour activer le picking optimisé."
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setAssignOpened(true)}
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Assigner un article
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
                <table className="w-full min-w-[760px] border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                      <th className="px-3.5 py-2.5 text-left">Article</th>
                      <th className="px-3 py-2.5 text-left">Emplacement</th>
                      <th className="px-3 py-2.5 text-left">Position</th>
                      <th className="px-3 py-2.5 text-right">Quantité</th>
                      <th className="px-3 py-2.5 text-center">Priorité</th>
                      <th className="w-[56px] px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/70">
                    {filteredProduitsEmplacements.map((pe) => (
                      <tr
                        key={pe.id}
                        className="transition-colors hover:bg-[var(--surface-soft)]/70"
                      >
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-[var(--foreground)]">
                            {pe.produit_designation}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">
                            {pe.produit_ref}
                            {pe.code_barre ? ` · ${pe.code_barre}` : ""}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-[var(--accent)]">
                            <MapPin className="h-3.5 w-3.5" />
                            {pe.emplacement_code}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[var(--muted)]">
                          {pe.zone} · A{pe.allee} · N{pe.niveau} · Bac {pe.bac}
                        </td>
                        <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right font-semibold">
                          {pe.quantite}{" "}
                          <span className="font-normal text-[var(--muted)]">
                            / {pe.capacite_max}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <StatusPill
                            tone={pe.est_principal ? "success" : "neutral"}
                            label={pe.est_principal ? "Principal" : "Secondaire"}
                          />
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRetirerAssignation(pe.id)}
                            title="Retirer"
                            className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-rose-500/10 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* TAB 3: PICKING LISTS */}
      {activeTab === "picking" ? (
        <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-soft)]/70 p-3.5 text-xs">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--accent)]">
                <Route className="h-4 w-4" />
              </div>
              <div>
                <div className="font-semibold text-[var(--foreground)]">
                  Optimiseur de picking (S-Shape)
                </div>
                <p className="mt-0.5 text-[var(--muted)]">
                  Sélectionnez un bon de livraison, de sortie ou de commande
                  pour générer un itinéraire en serpentin imprimable.
                </p>
              </div>
            </div>

            {recentDocuments.length === 0 ? (
              <EmptyState
                icon={<Route className="h-4.5 w-4.5" />}
                title="Aucun document éligible"
                description="Créez un BL, BS ou BC pour générer une picking list."
              />
            ) : (
              <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
                <table className="w-full min-w-[660px] border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                      <th className="px-3.5 py-2.5 text-left">Document</th>
                      <th className="px-3 py-2.5 text-left">Date</th>
                      <th className="px-3 py-2.5 text-left">Destinataire</th>
                      <th className="px-3 py-2.5 text-right">Lignes</th>
                      <th className="px-3.5 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/70">
                    {recentDocuments.map((doc) => {
                      const docNumero = `${doc.type.toUpperCase()}-${String(doc.numero).padStart(4, "0")}`;
                      const tone: StatusTone =
                        doc.type === "bl"
                          ? "info"
                          : doc.type === "bs"
                          ? "success"
                          : "warning";

                      return (
                        <tr
                          key={doc.id}
                          className="transition-colors hover:bg-[var(--surface-soft)]/70"
                        >
                          <td className="whitespace-nowrap px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <StatusPill
                                tone={tone}
                                label={doc.type.toUpperCase()}
                              />
                              <span className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                                {docNumero}
                              </span>
                            </div>
                          </td>
                          <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-[var(--muted)]">
                            {doc.date}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-[var(--foreground)]">
                            {doc.client_nom ||
                              doc.fournisseur_nom ||
                              "Magasin central"}
                          </td>
                          <td className="tabular-nums-lining px-3 py-2.5 text-right text-[var(--muted)]">
                            {doc.total_lignes}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="primary"
                                onClick={() => handleOpenPicking(doc.id)}
                                className="h-8 px-2.5 text-[11.5px]"
                              >
                                <Route className="h-3.5 w-3.5" />
                                Picking
                              </Button>
                              <button
                                type="button"
                                onClick={() =>
                                  window.open(
                                    `/print/picking/${doc.id}`,
                                    "_blank"
                                  )
                                }
                                title="Imprimer"
                                className="motion-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--foreground)]"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : null}

      <NouvelEmplacementModal
        opened={newEmpOpened}
        onClose={() => setNewEmpOpened(false)}
        branches={branches}
        currentBranchId={currentBranchId}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Emplacement(s) créé(s) avec succès.",
          });
          reloadData();
        }}
      />

      <AssignerEmplacementModal
        opened={assignOpened}
        onClose={() => setAssignOpened(false)}
        products={products}
        emplacements={emplacements}
        branches={branches}
        currentBranchId={currentBranchId}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Article assigné à l'emplacement.",
          });
          reloadData();
        }}
      />

      <PickingViewModal
        opened={Boolean(activePickingList)}
        onClose={() => setActivePickingList(null)}
        pickingList={activePickingList}
      />
    </div>
  );
}
