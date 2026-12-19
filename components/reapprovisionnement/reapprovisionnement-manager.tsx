"use client";

import * as React from "react";
import Link from "next/link";
import { Checkbox } from "@mantine/core";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingCart,
  X,
} from "lucide-react";

import {
  calculerBesoinsApprovisionnementAction,
  genererBonsCommandeFournisseurAction,
  getReapproKPIsAction,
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
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { REAPPRO_URGENCE_LABELS } from "@/lib/constants";
import {
  type BranchRecord,
  type ReapproKPIs,
  type ReapproSuggestionRecord,
} from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { ConfigSeuilsModal } from "./config-seuils-modal";

interface Props {
  initialSuggestions: ReapproSuggestionRecord[];
  initialKPIs: ReapproKPIs;
  categories: string[];
  fournisseurs: Array<{ id: number; nom: string }>;
  branches: BranchRecord[];
  currentBranchId?: number;
}

function getUrgenceTone(urgence: string): StatusTone {
  if (urgence === "rupture" || urgence === "critique") return "danger";
  if (urgence === "a_commander") return "warning";
  if (urgence === "optimal") return "success";
  if (urgence === "surstock") return "info";
  return "neutral";
}

export function ReapprovisionnementManager({
  initialSuggestions,
  initialKPIs,
  categories,
  fournisseurs,
  branches,
  currentBranchId,
}: Props) {
  const [isPending, startTransition] = React.useTransition();
  const [suggestions, setSuggestions] =
    React.useState<ReapproSuggestionRecord[]>(initialSuggestions);
  const [kpis, setKpis] = React.useState<ReapproKPIs>(initialKPIs);
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>(
    currentBranchId ? String(currentBranchId) : "all"
  );

  const [horizonJours, setHorizonJours] = React.useState<number>(30);
  const [urgenceFilter, setUrgenceFilter] = React.useState<string>("all");
  const [categorieFilter, setCategorieFilter] = React.useState<string>("all");
  const [fournisseurFilter, setFournisseurFilter] =
    React.useState<string>("all");
  const [search, setSearch] = React.useState<string>("");

  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(new Set());
  const [customQuantities, setCustomQuantities] = React.useState<
    Record<number, number>
  >({});

  const [editingProduct, setEditingProduct] =
    React.useState<ReapproSuggestionRecord | null>(null);

  const [orderSheetOpen, setOrderSheetOpen] = React.useState(false);
  const [dateLivraisonSouhaitee, setDateLivraisonSouhaitee] =
    React.useState("");
  const [notesCommande, setNotesCommande] = React.useState("");
  const [generatedResults, setGeneratedResults] = React.useState<Array<{
    bcId: number;
    bcNumero: number;
    fournisseurNom: string;
    montantHT: number;
    totalArticles: number;
  }> | null>(null);

  const [bannerMessage, setBannerMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const reloadData = (horizon = horizonJours, branch = selectedBranchId) => {
    startTransition(async () => {
      const bId = branch === "all" ? undefined : Number(branch);
      const resKpis = await getReapproKPIsAction({
        branchId: bId,
        horizonJours: horizon,
      });
      if (resKpis.success) setKpis(resKpis.kpis);

      const resList = await calculerBesoinsApprovisionnementAction({
        branchId: bId,
        horizonJours: horizon,
        categorie: categorieFilter === "all" ? undefined : categorieFilter,
        fournisseurId:
          fournisseurFilter === "all" ? undefined : Number(fournisseurFilter),
        search: search || undefined,
      });
      if (resList.success) setSuggestions(resList.suggestions);
    });
  };

  const filteredSuggestions = React.useMemo(() => {
    return suggestions.filter((s) => {
      if (urgenceFilter !== "all" && s.urgence !== urgenceFilter) return false;
      if (categorieFilter !== "all" && s.categorie !== categorieFilter)
        return false;
      if (
        fournisseurFilter !== "all" &&
        String(s.fournisseur_id) !== fournisseurFilter
      )
        return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          s.reference.toLowerCase().includes(q) ||
          s.designation.toLowerCase().includes(q) ||
          (s.emplacement_code || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [suggestions, urgenceFilter, categorieFilter, fournisseurFilter, search]);

  const selectAllNeedingOrder = () => {
    const ids = new Set<number>();
    for (const s of filteredSuggestions) {
      if (
        s.urgence === "rupture" ||
        s.urgence === "critique" ||
        s.urgence === "a_commander"
      ) {
        ids.add(s.produit_id);
      }
    }
    setSelectedIds(ids);
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    if (
      selectedIds.size === filteredSuggestions.length &&
      filteredSuggestions.length > 0
    ) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredSuggestions.map((s) => s.produit_id)));
    }
  };

  // Group selected items by supplier for the order preview sheet
  const selectedSummary = React.useMemo(() => {
    const groups = new Map<
      string,
      { fournisseur: string; count: number; totalHT: number }
    >();
    let grandTotal = 0;
    for (const id of selectedIds) {
      const s = suggestions.find((x) => x.produit_id === id);
      if (!s) continue;
      const qty =
        customQuantities[id] !== undefined
          ? customQuantities[id]
          : s.quantite_suggeree || s.stock_minimum || 1;
      const lineTotal = qty * (s.prix_achat_ht || 0);
      grandTotal += lineTotal;
      const key = s.fournisseur_nom || "Non assigné";
      const cur = groups.get(key) || { fournisseur: key, count: 0, totalHT: 0 };
      cur.count += 1;
      cur.totalHT += lineTotal;
      groups.set(key, cur);
    }
    return { groups: Array.from(groups.values()), grandTotal };
  }, [selectedIds, suggestions, customQuantities]);

  const handleCreateOrders = () => {
    if (selectedIds.size === 0) return;

    const itemsToOrder = Array.from(selectedIds).map((id) => {
      const s = suggestions.find((x) => x.produit_id === id);
      const qty =
        customQuantities[id] !== undefined
          ? customQuantities[id]
          : s?.quantite_suggeree || s?.stock_minimum || 1;
      return {
        produitId: id,
        quantite: qty > 0 ? qty : 1,
        prixUnitaireHT: s?.prix_achat_ht,
      };
    });

    startTransition(async () => {
      const bId =
        selectedBranchId === "all" ? undefined : Number(selectedBranchId);
      const res = await genererBonsCommandeFournisseurAction(itemsToOrder, {
        branchId: bId,
        dateLivraisonSouhaitee: dateLivraisonSouhaitee || undefined,
        notes: notesCommande || undefined,
      });

      if (res.success && res.bcs.length > 0) {
        setGeneratedResults(res.bcs);
        setSelectedIds(new Set());
        setBannerMessage({
          type: "success",
          text: `${res.bcs.length} bon(s) de commande fournisseur généré(s).`,
        });
        reloadData();
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Impossible de générer les bons de commande.",
        });
      }
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
      <PageHeading
        title="Réapprovisionnement"
        description="Besoins calculés selon les seuils min/max, délais fournisseurs et ventes moyennes (VMJ)."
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
              Recalculer
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={selectedIds.size === 0}
              onClick={() => {
                setGeneratedResults(null);
                setOrderSheetOpen(true);
              }}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Générer BC ({selectedIds.size})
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
          label="À réapprovisionner"
          value={`${kpis.articlesACommander}`}
          meta="Stock net ≤ point de commande"
        />
        <KpiTile
          label="En rupture"
          value={`${kpis.articlesEnRupture}`}
          meta="Stock physique = 0"
        />
        <KpiTile
          label="Budget estimé (HT)"
          value={`${formatNumber(kpis.budgetReapproEstimeHT)} DH`}
          meta={`Pour ${kpis.fournisseursConcernes} fournisseur(s)`}
        />
        <KpiTile
          label="En surstock"
          value={`${kpis.articlesSurstock}`}
          meta="Stock > seuil maximum"
        />
      </div>

      {/* Filters + Suggestions Ledger */}
      <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
        <div className="space-y-3">
          {/* Row 1: Horizon & Depot */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                Horizon VMJ
              </span>
              <div className="clinicos-segmented">
                {[
                  { value: 30, label: "30 jours" },
                  { value: 60, label: "60 jours" },
                  { value: 90, label: "90 jours" },
                ].map((h) => (
                  <button
                    key={h.value}
                    type="button"
                    data-active={horizonJours === h.value}
                    onClick={() => {
                      setHorizonJours(h.value);
                      reloadData(h.value);
                    }}
                    className="clinicos-segmented-tab whitespace-nowrap px-3"
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            {branches.length > 0 ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)] sm:inline">
                  Dépôt
                </span>
                <Select
                  value={selectedBranchId}
                  onValueChange={(val) => {
                    setSelectedBranchId(val);
                    reloadData(horizonJours, val);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[210px]">
                    <SelectValue placeholder="Tous les dépôts">
                      {selectedBranchId === "all"
                        ? "Tous les dépôts"
                        : (branches.find((b) => String(b.id) === selectedBranchId)?.name ?? "Tous les dépôts")}
                    </SelectValue>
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
              </div>
            ) : null}
          </div>

          {/* Row 2: Search + Filters + Quick Select */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-[230px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Réf, désignation, bac..."
                  className="pl-8 pr-8"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <Select value={urgenceFilter} onValueChange={setUrgenceFilter}>
                <SelectTrigger className="w-[190px]">
                  <SelectValue placeholder="Urgence">
                    {({
                      all: "Toutes urgences",
                      rupture: "Rupture",
                      critique: "Critique",
                      a_commander: "À commander",
                      optimal: "Optimal",
                      surstock: "Surstock",
                    } as Record<string, string>)[urgenceFilter] ?? "Toutes urgences"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes urgences</SelectItem>
                  <SelectItem value="rupture">Rupture</SelectItem>
                  <SelectItem value="critique">Critique</SelectItem>
                  <SelectItem value="a_commander">À commander</SelectItem>
                  <SelectItem value="optimal">Optimal</SelectItem>
                  <SelectItem value="surstock">Surstock</SelectItem>
                </SelectContent>
              </Select>

              <Select value={categorieFilter} onValueChange={setCategorieFilter}>
                <SelectTrigger className="w-[195px]">
                  <SelectValue placeholder="Catégorie">
                    {categorieFilter === "all" ? "Toutes catégories" : categorieFilter}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes catégories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={fournisseurFilter}
                onValueChange={setFournisseurFilter}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Fournisseur">
                    {fournisseurFilter === "all"
                      ? "Tous fournisseurs"
                      : (fournisseurs.find((f) => String(f.id) === fournisseurFilter)?.nom ?? "Tous fournisseurs")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous fournisseurs</SelectItem>
                  {fournisseurs.map((f) => (
                    <SelectItem key={f.id} value={String(f.id)}>
                      {f.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {selectedIds.size > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedIds(new Set())}
                >
                  Effacer ({selectedIds.size})
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                onClick={selectAllNeedingOrder}
              >
                Sélectionner urgences ({kpis.articlesACommander})
              </Button>
            </div>
          </div>

          {/* Ledger Table */}
          {filteredSuggestions.length === 0 ? (
            <div className="pt-2">
              <EmptyState
                icon={<ShoppingCart className="h-4.5 w-4.5" />}
                title="Aucun article à réapprovisionner"
                description="Ajustez vos filtres ou changez l'horizon VMJ."
              />
            </div>
          ) : (
            <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
              <table className="w-full min-w-[960px] border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                    <th className="w-[40px] px-3 py-2.5 text-center">
                      <Checkbox
                        size="xs"
                        checked={
                          selectedIds.size === filteredSuggestions.length &&
                          filteredSuggestions.length > 0
                        }
                        indeterminate={
                          selectedIds.size > 0 &&
                          selectedIds.size < filteredSuggestions.length
                        }
                        onChange={toggleSelectAllVisible}
                      />
                    </th>
                    <th className="px-3 py-2.5 text-left">Article</th>
                    <th className="px-3 py-2.5 text-right">Stock</th>
                    <th className="px-3 py-2.5 text-center">Min / Max</th>
                    <th className="px-3 py-2.5 text-center">VMJ</th>
                    <th className="px-3 py-2.5 text-center">ROP</th>
                    <th className="px-3 py-2.5 text-left">Fournisseur</th>
                    <th className="px-3 py-2.5 text-right">Qté suggérée</th>
                    <th className="px-3 py-2.5 text-right">Estimé HT</th>
                    <th className="px-3 py-2.5 text-center">Statut</th>
                    <th className="w-[52px] px-2.5 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/70">
                  {filteredSuggestions.map((item) => {
                    const isSelected = selectedIds.has(item.produit_id);
                    const customQty =
                      customQuantities[item.produit_id] !== undefined
                        ? customQuantities[item.produit_id]
                        : item.quantite_suggeree;
                    const step = item.conditionnement_achat || 1;
                    const urgenceConfig = REAPPRO_URGENCE_LABELS[
                      item.urgence
                    ] || { label: item.urgence };

                    return (
                      <tr
                        key={item.produit_id}
                        className={cn(
                          "transition-colors hover:bg-[var(--surface-soft)]/70",
                          isSelected && "bg-[var(--accent)]/[0.045]"
                        )}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <Checkbox
                            size="xs"
                            checked={isSelected}
                            onChange={() => toggleSelect(item.produit_id)}
                          />
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[var(--foreground)]">
                            {item.designation}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                            <span>{item.reference}</span>
                            {item.emplacement_code ? (
                              <span className="inline-flex items-center gap-0.5 text-[var(--accent)]">
                                <MapPin className="h-3 w-3" />
                                {item.emplacement_code}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right">
                          <div
                            className={cn(
                              "font-semibold",
                              item.stock_actuel <= 0
                                ? "text-rose-600"
                                : "text-[var(--foreground)]"
                            )}
                          >
                            {item.stock_actuel} {item.unite}
                          </div>
                          {item.quantite_en_commande > 0 ? (
                            <div className="text-[10.5px] text-emerald-600">
                              +{item.quantite_en_commande} en cmd
                            </div>
                          ) : null}
                        </td>

                        <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-center text-xs">
                          <div>
                            <span className="font-medium text-amber-700">
                              {item.stock_minimum}
                            </span>{" "}
                            <span className="text-[var(--muted)]">
                              / {item.stock_maximum}
                            </span>
                          </div>
                          {item.conditionnement_achat > 1 ? (
                            <div className="text-[10.5px] text-[var(--muted)]">
                              colis ×{item.conditionnement_achat}
                            </div>
                          ) : null}
                        </td>

                        <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-center">
                          <div className="font-medium text-[var(--foreground)]">
                            {item.vmj > 0 ? item.vmj : "0"}
                          </div>
                          <div className="text-[10.5px] text-[var(--muted)]">
                            {item.jours_autonomie < 999
                              ? `~${item.jours_autonomie}j`
                              : "∞"}
                          </div>
                        </td>

                        <td className="tabular-nums-lining px-3 py-2.5 text-center">
                          <span className="inline-flex min-w-[28px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                            {item.rop}
                          </span>
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="max-w-[160px] truncate font-medium text-[var(--foreground)]">
                            {item.fournisseur_nom || "Non assigné"}
                          </div>
                          <div className="text-[10.5px] text-[var(--muted)]">
                            Délai {item.delai_livraison_jours}j
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          {isSelected ? (
                            <div className="ml-auto inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomQuantities((prev) => ({
                                    ...prev,
                                    [item.produit_id]: Math.max(
                                      0,
                                      customQty - step
                                    ),
                                  }))
                                }
                                className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--card)]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <input
                                type="number"
                                min="0"
                                value={customQty}
                                onChange={(e) =>
                                  setCustomQuantities((prev) => ({
                                    ...prev,
                                    [item.produit_id]: Math.max(
                                      0,
                                      parseFloat(e.target.value) || 0
                                    ),
                                  }))
                                }
                                className="tabular-nums-lining h-6 w-12 bg-transparent text-center text-xs font-semibold focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomQuantities((prev) => ({
                                    ...prev,
                                    [item.produit_id]: customQty + step,
                                  }))
                                }
                                className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--card)]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <span
                              className={cn(
                                "tabular-nums-lining font-semibold",
                                item.quantite_suggeree > 0
                                  ? "text-emerald-600"
                                  : "text-[var(--muted)]"
                              )}
                            >
                              {item.quantite_suggeree} {item.unite}
                            </span>
                          )}
                        </td>

                        <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right font-medium text-[var(--foreground)]">
                          {formatNumber(
                            isSelected
                              ? customQty * item.prix_achat_ht
                              : item.montant_estime_ht
                          )}{" "}
                          <span className="text-[11px] font-normal text-[var(--muted)]">
                            DH
                          </span>
                        </td>

                        <td className="px-3 py-2.5 text-center">
                          <StatusPill
                            tone={getUrgenceTone(item.urgence)}
                            label={urgenceConfig.label}
                          />
                        </td>

                        <td className="px-2.5 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(item)}
                            title="Configurer seuils et fournisseur"
                            className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--accent)]"
                          >
                            <Settings2 className="h-3.5 w-3.5" />
                          </button>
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

      {/* Seuils & Fournisseur Slide-over */}
      <ConfigSeuilsModal
        opened={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        product={editingProduct}
        fournisseurs={fournisseurs}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Seuils du produit mis à jour.",
          });
          reloadData();
        }}
      />

      {/* Generate Purchase Orders Slide-over */}
      <Sheet
        open={orderSheetOpen}
        onOpenChange={(open) => {
          if (!open) setOrderSheetOpen(false);
        }}
      >
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[540px]"
        >
          <div className="shrink-0 border-b border-[var(--border)] px-5 py-4 pr-14">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
                <ShoppingCart className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                  Générer les bons de commande
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Regroupement automatique par fournisseur principal.
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {generatedResults ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    {generatedResults.length} bon(s) créé(s) en brouillon dans
                    Bons de commande.
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                        <th className="px-3.5 py-2 text-left">N° Bon</th>
                        <th className="px-3 py-2 text-left">Fournisseur</th>
                        <th className="px-3 py-2 text-right">Articles</th>
                        <th className="px-3.5 py-2 text-right">Total HT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]/70">
                      {generatedResults.map((bc) => (
                        <tr key={bc.bcId}>
                          <td className="tabular-nums-lining px-3.5 py-2.5 font-semibold text-[var(--accent)]">
                            BC-{String(bc.bcNumero).padStart(4, "0")}
                          </td>
                          <td className="px-3 py-2.5 font-medium">
                            {bc.fournisseurNom}
                          </td>
                          <td className="tabular-nums-lining px-3 py-2.5 text-right text-[var(--muted)]">
                            {bc.totalArticles}
                          </td>
                          <td className="tabular-nums-lining px-3.5 py-2.5 text-right font-semibold">
                            {formatNumber(bc.montantHT)} DH
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)]/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--muted)]">
                      Répartition par fournisseur ({selectedSummary.groups.length})
                    </span>
                    <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                      {formatNumber(selectedSummary.grandTotal)} DH HT
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {selectedSummary.groups.map((g) => (
                      <div
                        key={g.fournisseur}
                        className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[var(--foreground)]">
                          {g.fournisseur}{" "}
                          <span className="text-[var(--muted)]">
                            ({g.count} art.)
                          </span>
                        </span>
                        <span className="tabular-nums-lining font-semibold">
                          {formatNumber(g.totalHT)} DH
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Date de livraison souhaitée
                  </label>
                  <Input
                    type="date"
                    value={dateLivraisonSouhaitee}
                    onChange={(e) => setDateLivraisonSouhaitee(e.target.value)}
                  />
                </div>

                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Notes / instructions
                  </label>
                  <Textarea
                    rows={3}
                    value={notesCommande}
                    onChange={(e) => setNotesCommande(e.target.value)}
                    placeholder="Ex : Livraison urgente avant vendredi..."
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-soft)]/70 px-5 py-3.5">
            {generatedResults ? (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setOrderSheetOpen(false)}
                >
                  Fermer
                </Button>
                <Link
                  href="/bons-commande"
                  className="motion-press inline-flex h-8.5 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-[var(--accent-foreground)] hover:opacity-95"
                >
                  Voir les bons de commande
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setOrderSheetOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isPending || selectedIds.size === 0}
                  onClick={handleCreateOrders}
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  {isPending
                    ? "Génération..."
                    : `Confirmer (${selectedIds.size})`}
                </Button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
