"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Menu, Modal } from "@mantine/core";
import {
  AlertOctagon,
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ExternalLink,
  Lock,
  MoreVertical,
  PackageCheck,
  Plus,
  QrCode,
  Search,
  Tag,
  Warehouse,
  Wrench,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { StatusPill, type StatusTone } from "@/components/app-ui/status-pill";
import { NouveauLotModal } from "@/components/lots-series/nouveau-lot-modal";
import { NouvelleSerieModal } from "@/components/lots-series/nouvelle-serie-modal";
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
import { Textarea } from "@/components/ui/textarea";
import {
  bloquerLotQuarantaineAction,
  changerStatutSerieAction,
} from "@/app/actions";
import {
  type BranchRecord,
  type LotsSeriesKPIs,
  type ProductRecord,
  type ProduitLotRecord,
  type ProduitSerieRecord,
  type SerieStatut,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lots: ProduitLotRecord[];
  series: ProduitSerieRecord[];
  kpis: LotsSeriesKPIs;
  branches: BranchRecord[];
  products: ProductRecord[];
  currentBranchId?: number;
};

export function LotsSeriesManager({
  lots,
  series,
  kpis,
  branches,
  products,
  currentBranchId,
}: Props) {
  void currentBranchId;
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [bannerMessage, setBannerMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [lotModalOpen, setLotModalOpen] = React.useState(false);
  const [serieModalOpen, setSerieModalOpen] = React.useState(false);
  const [quarantineLot, setQuarantineLot] =
    React.useState<ProduitLotRecord | null>(null);
  const [quarantineMotif, setQuarantineMotif] = React.useState(
    "Date DLC dépassée / Retrait du rayon"
  );

  const [activeTab, setActiveTab] = React.useState<"lots" | "series">("lots");

  // Default to "all" so expired/active lots across every depot are visible immediately
  const [lotStatutFilter, setLotStatutFilter] = React.useState<string>("all");
  const [lotBranchFilter, setLotBranchFilter] = React.useState<string>("all");
  const [lotSearchQuery, setLotSearchQuery] = React.useState<string>("");

  const [serieStatutFilter, setSerieStatutFilter] =
    React.useState<string>("all");
  const [serieBranchFilter, setSerieBranchFilter] =
    React.useState<string>("all");
  const [serieSearchQuery, setSerieSearchQuery] = React.useState<string>("");

  const filteredLots = React.useMemo(() => {
    return lots.filter((lot) => {
      if (lotStatutFilter === "alerte_only") {
        if (lot.statut !== "perime" && lot.statut !== "alerte_peremption")
          return false;
      } else if (lotStatutFilter !== "all" && lot.statut !== lotStatutFilter) {
        return false;
      }
      if (
        lotBranchFilter !== "all" &&
        String(lot.branch_id) !== lotBranchFilter
      ) {
        return false;
      }
      if (lotSearchQuery.trim()) {
        const q = lotSearchQuery.toLowerCase();
        const hit =
          lot.numero_lot?.toLowerCase().includes(q) ||
          lot.produit_designation?.toLowerCase().includes(q) ||
          lot.code_barre?.toLowerCase().includes(q) ||
          lot.produit_ref?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [lots, lotStatutFilter, lotBranchFilter, lotSearchQuery]);

  const filteredSeries = React.useMemo(() => {
    return series.filter((s) => {
      if (serieStatutFilter !== "all" && s.statut !== serieStatutFilter)
        return false;
      if (
        serieBranchFilter !== "all" &&
        String(s.branch_id) !== serieBranchFilter
      )
        return false;
      if (serieSearchQuery.trim()) {
        const q = serieSearchQuery.toLowerCase();
        const hit =
          s.numero_serie?.toLowerCase().includes(q) ||
          s.produit_designation?.toLowerCase().includes(q) ||
          s.code_barre?.toLowerCase().includes(q) ||
          String(s.document_vente_numero || "")
            .toLowerCase()
            .includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [series, serieStatutFilter, serieBranchFilter, serieSearchQuery]);

  const handleQuarantineConfirm = () => {
    if (!quarantineLot) return;
    startTransition(async () => {
      const res = await bloquerLotQuarantaineAction(
        quarantineLot.id,
        quarantineMotif
      );
      if (res.success) {
        setBannerMessage({
          type: "success",
          text: `Lot ${quarantineLot.numero_lot} placé en quarantaine.`,
        });
        setQuarantineLot(null);
        router.refresh();
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Impossible de bloquer le lot.",
        });
      }
    });
  };

  const handleChangerStatutSerie = (
    id: number,
    statut: SerieStatut,
    label: string
  ) => {
    startTransition(async () => {
      const res = await changerStatutSerieAction(id, statut);
      if (res.success) {
        setBannerMessage({
          type: "success",
          text: `Statut mis à jour : ${label}.`,
        });
        router.refresh();
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Échec de la mise à jour.",
        });
      }
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
      <PageHeading
        title="Lots, DLC & Séries (S/N)"
        description="Traçabilité des dates de péremption et numéros de série sous garantie."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLotModalOpen(true)}
            >
              <Tag className="h-3.5 w-3.5" />
              Nouveau lot
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => setSerieModalOpen(true)}
            >
              <QrCode className="h-3.5 w-3.5" />
              Nouveau S/N
            </Button>
          </div>
        }
      />

      {kpis.lotsPerimes > 0 ? (
        <div className="motion-enter flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-800">
          <span className="inline-flex items-center gap-2">
            <AlertOctagon className="h-4 w-4 shrink-0 text-rose-600" />
            <span>
              <strong>{kpis.lotsPerimes} lot(s) périmé(s)</strong> en stock. Isolez-les en quarantaine pour bloquer la vente.
            </span>
          </span>
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              setActiveTab("lots");
              setLotStatutFilter("perime");
              setLotBranchFilter("all");
            }}
            className="h-7 px-2.5 text-[11px]"
          >
            Voir les périmés
          </Button>
        </div>
      ) : null}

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
          label="Lots actifs"
          value={`${kpis.totalLotsActifs}`}
          meta="En stock et conformes"
        />
        <KpiTile
          label="DLC dépassée"
          value={`${kpis.lotsPerimes}`}
          meta="Mise en quarantaine requise"
        />
        <KpiTile
          label="DLC imminente"
          value={`${kpis.lotsAlerteUrgent + kpis.lotsAlerteAttention}`}
          meta="Expire sous 15 à 60 jours"
        />
        <KpiTile
          label="Séries garanties"
          value={`${kpis.seriesSousGarantie}`}
          meta={`Sur ${kpis.totalSeriesActives} unités en stock`}
        />
      </div>

      {/* Main Segmented View Switcher */}
      <div className="clinicos-segmented relative z-10 inline-flex" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "lots"}
          data-active={activeTab === "lots"}
          onClick={() => setActiveTab("lots")}
          className="clinicos-segmented-tab px-4"
        >
          Lots & DLC ({lots.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "series"}
          data-active={activeTab === "series"}
          onClick={() => setActiveTab("series")}
          className="clinicos-segmented-tab px-4"
        >
          Numéros de série ({series.length})
        </button>
      </div>

      {/* TAB 1: LOTS & DLC */}
      {activeTab === "lots" ? (
        <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="clinicos-segmented w-full overflow-x-auto lg:w-auto">
                {[
                  { id: "all", label: "Tous" },
                  { id: "alerte_only", label: "Alertes / Périmés" },
                  { id: "actif", label: "Actifs" },
                  { id: "quarantaine", label: "Quarantaine" },
                  { id: "epuise", label: "Épuisés" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    data-active={lotStatutFilter === t.id}
                    onClick={() => setLotStatutFilter(t.id)}
                    className="clinicos-segmented-tab whitespace-nowrap px-3"
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {branches.length > 1 ? (
                  <Select
                    value={lotBranchFilter}
                    onValueChange={setLotBranchFilter}
                  >
                    <SelectTrigger className="w-full sm:w-[200px]">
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

                <div className="relative w-full sm:w-[240px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  <Input
                    value={lotSearchQuery}
                    onChange={(e) => setLotSearchQuery(e.target.value)}
                    placeholder="Lot, article, code-barres..."
                    className="pl-8 pr-8"
                  />
                  {lotSearchQuery ? (
                    <button
                      type="button"
                      onClick={() => setLotSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {filteredLots.length === 0 ? (
              <div className="pt-2">
                <EmptyState
                  icon={<Tag className="h-4.5 w-4.5" />}
                  title="Aucun lot trouvé"
                  description="Ajustez vos filtres ou enregistrez un nouveau lot."
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setLotModalOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Enregistrer un lot
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
                <table className="w-full min-w-[820px] border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                      <th className="px-3.5 py-2.5 text-left">Article</th>
                      <th className="px-3 py-2.5 text-left">N° de lot</th>
                      <th className="px-3 py-2.5 text-left">Dépôt</th>
                      <th className="px-3 py-2.5 text-left">DLC</th>
                      <th className="px-3 py-2.5 text-right">Stock restant</th>
                      <th className="px-3 py-2.5 text-left">Statut</th>
                      <th className="px-3.5 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/70">
                    {filteredLots.map((lot) => {
                      const j = lot.jours_restants ?? 999;
                      let dlcTone: StatusTone = "success";
                      let dlcLabel = `${j}j restants`;
                      if (lot.statut === "quarantaine") {
                        dlcTone = "danger";
                        dlcLabel = "Quarantaine";
                      } else if (lot.statut === "epuise") {
                        dlcTone = "neutral";
                        dlcLabel = "Épuisé";
                      } else if (j <= 0) {
                        dlcTone = "danger";
                        dlcLabel = `Périmé (${Math.abs(j)}j)`;
                      } else if (j <= 15) {
                        dlcTone = "danger";
                        dlcLabel = `Urgent (${j}j)`;
                      } else if (j <= 60) {
                        dlcTone = "warning";
                        dlcLabel = `Alerte (${j}j)`;
                      }

                      const statutTone: StatusTone =
                        lot.statut === "actif"
                          ? "success"
                          : lot.statut === "alerte_peremption"
                          ? "warning"
                          : lot.statut === "quarantaine" || lot.statut === "perime"
                          ? "danger"
                          : "neutral";

                      const statutLabel =
                        lot.statut === "actif"
                          ? "Conforme"
                          : lot.statut === "alerte_peremption"
                          ? "À déstocker"
                          : lot.statut === "perime"
                          ? "Périmé"
                          : lot.statut === "quarantaine"
                          ? "Quarantaine"
                          : "Épuisé";

                      return (
                        <tr
                          key={lot.id}
                          className="transition-colors hover:bg-[var(--surface-soft)]/70"
                        >
                          <td className="px-3.5 py-2.5">
                            <div className="font-medium text-[var(--foreground)]">
                              {lot.produit_designation}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {lot.produit_ref}
                              {lot.code_barre ? ` · ${lot.code_barre}` : ""}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-mono text-[12px] font-semibold text-[var(--foreground)]">
                              {lot.numero_lot}
                            </div>
                            {lot.notes ? (
                              <div className="max-w-[200px] truncate text-[11px] text-[var(--muted)]">
                                {lot.notes}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1.5">
                              <Warehouse className="h-3.5 w-3.5 text-[var(--muted)]" />
                              {lot.branch_name}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <div className="tabular-nums-lining font-medium text-[var(--foreground)]">
                              {new Date(lot.date_peremption).toLocaleDateString(
                                "fr-FR"
                              )}
                            </div>
                            <div className="mt-0.5">
                              <StatusPill tone={dlcTone} label={dlcLabel} />
                            </div>
                          </td>
                          <td className="tabular-nums-lining whitespace-nowrap px-3 py-2.5 text-right">
                            <div className="font-semibold text-[var(--foreground)]">
                              {lot.quantite_restante} {lot.unite || "u"}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              sur {lot.quantite_initiale}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusPill tone={statutTone} label={statutLabel} />
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                            {lot.statut !== "quarantaine" &&
                            lot.quantite_restante > 0 ? (
                              <Button
                                type="button"
                                variant="danger"
                                onClick={() => setQuarantineLot(lot)}
                                className="h-7 px-2.5 text-[11px]"
                              >
                                <Lock className="h-3 w-3" />
                                Quarantaine
                              </Button>
                            ) : lot.statut === "quarantaine" ? (
                              <StatusPill tone="danger" label="Bloqué vente" />
                            ) : null}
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

      {/* TAB 2: SERIES (S/N) */}
      {activeTab === "series" ? (
        <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="clinicos-segmented w-full overflow-x-auto lg:w-auto">
                {[
                  { id: "all", label: "Toutes" },
                  { id: "en_stock", label: "En stock" },
                  { id: "vendu", label: "Vendu" },
                  { id: "sav", label: "En SAV" },
                  { id: "defectueux", label: "Défectueux" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    data-active={serieStatutFilter === t.id}
                    onClick={() => setSerieStatutFilter(t.id)}
                    className="clinicos-segmented-tab whitespace-nowrap px-3"
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {branches.length > 1 ? (
                  <Select
                    value={serieBranchFilter}
                    onValueChange={setSerieBranchFilter}
                  >
                    <SelectTrigger className="w-full sm:w-[200px]">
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

                <div className="relative w-full sm:w-[240px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  <Input
                    value={serieSearchQuery}
                    onChange={(e) => setSerieSearchQuery(e.target.value)}
                    placeholder="S/N, appareil, document..."
                    className="pl-8 pr-8"
                  />
                  {serieSearchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSerieSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {filteredSeries.length === 0 ? (
              <div className="pt-2">
                <EmptyState
                  icon={<QrCode className="h-4.5 w-4.5" />}
                  title="Aucun numéro de série trouvé"
                  description="Enregistrez une première unité S/N pour suivre sa garantie."
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => setSerieModalOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Enregistrer un S/N
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
                <table className="w-full min-w-[820px] border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                      <th className="px-3.5 py-2.5 text-left">Appareil</th>
                      <th className="px-3 py-2.5 text-left">S/N</th>
                      <th className="px-3 py-2.5 text-left">Dépôt</th>
                      <th className="px-3 py-2.5 text-left">Garantie</th>
                      <th className="px-3 py-2.5 text-left">Statut</th>
                      <th className="px-3 py-2.5 text-left">Document</th>
                      <th className="px-3.5 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]/70">
                    {filteredSeries.map((s) => {
                      const hasWarranty = Boolean(s.garantie_fin_date);
                      const daysLeft = s.jours_garantie_restants ?? 0;
                      const statutTone: StatusTone =
                        s.statut === "en_stock"
                          ? "success"
                          : s.statut === "vendu"
                          ? "info"
                          : s.statut === "sav"
                          ? "warning"
                          : "danger";
                      const statutLabel =
                        s.statut === "en_stock"
                          ? "En stock"
                          : s.statut === "vendu"
                          ? "Vendu"
                          : s.statut === "sav"
                          ? "En SAV"
                          : "Défectueux";

                      return (
                        <tr
                          key={s.id}
                          className="transition-colors hover:bg-[var(--surface-soft)]/70"
                        >
                          <td className="px-3.5 py-2.5">
                            <div className="font-medium text-[var(--foreground)]">
                              {s.produit_designation}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {s.produit_ref}
                              {s.code_barre ? ` · ${s.code_barre}` : ""}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[var(--accent)]">
                              {s.numero_serie}
                            </span>
                            {s.notes ? (
                              <div className="mt-0.5 max-w-[180px] truncate text-[11px] text-[var(--muted)]">
                                {s.notes}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1.5">
                              <Warehouse className="h-3.5 w-3.5 text-[var(--muted)]" />
                              {s.branch_name}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5">
                            {hasWarranty ? (
                              <div>
                                <div className="tabular-nums-lining font-medium">
                                  {new Date(
                                    s.garantie_fin_date!
                                  ).toLocaleDateString("fr-FR")}
                                </div>
                                <div className="mt-0.5">
                                  <StatusPill
                                    tone={daysLeft > 0 ? "success" : "neutral"}
                                    label={
                                      daysLeft > 0
                                        ? `${daysLeft}j restants`
                                        : "Expirée"
                                    }
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-[var(--muted)]">
                                Non renseignée
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusPill tone={statutTone} label={statutLabel} />
                          </td>
                          <td className="px-3 py-2.5 text-xs">
                            {s.document_vente_numero ? (
                              <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                                <ExternalLink className="h-3 w-3" />
                                {s.document_vente_numero}
                              </span>
                            ) : s.document_achat_ref ? (
                              <span className="text-[var(--muted)]">
                                Achat : {s.document_achat_ref}
                              </span>
                            ) : (
                              <span className="text-[var(--muted)]">—</span>
                            )}
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <Menu position="bottom-end" shadow="md">
                              <Menu.Target>
                                <button
                                  type="button"
                                  className="motion-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--foreground)]"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                              </Menu.Target>
                              <Menu.Dropdown>
                                {s.statut !== "en_stock" ? (
                                  <Menu.Item
                                    leftSection={<Boxes size={14} />}
                                    onClick={() =>
                                      handleChangerStatutSerie(
                                        s.id,
                                        "en_stock",
                                        "En stock"
                                      )
                                    }
                                  >
                                    Remettre en stock
                                  </Menu.Item>
                                ) : null}
                                {s.statut !== "sav" ? (
                                  <Menu.Item
                                    leftSection={<Wrench size={14} />}
                                    onClick={() =>
                                      handleChangerStatutSerie(
                                        s.id,
                                        "sav",
                                        "En SAV"
                                      )
                                    }
                                  >
                                    Envoyer en SAV
                                  </Menu.Item>
                                ) : null}
                                {s.statut !== "defectueux" ? (
                                  <Menu.Item
                                    color="red"
                                    leftSection={<AlertTriangle size={14} />}
                                    onClick={() =>
                                      handleChangerStatutSerie(
                                        s.id,
                                        "defectueux",
                                        "Défectueux"
                                      )
                                    }
                                  >
                                    Déclarer défectueux
                                  </Menu.Item>
                                ) : null}
                                {s.statut !== "vendu" ? (
                                  <Menu.Item
                                    leftSection={<PackageCheck size={14} />}
                                    onClick={() =>
                                      handleChangerStatutSerie(
                                        s.id,
                                        "vendu",
                                        "Vendu"
                                      )
                                    }
                                  >
                                    Marquer vendu
                                  </Menu.Item>
                                ) : null}
                              </Menu.Dropdown>
                            </Menu>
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

      {/* Quarantine Modal */}
      <Modal
        opened={Boolean(quarantineLot)}
        onClose={() => setQuarantineLot(null)}
        centered
        radius="lg"
        overlayProps={{ backgroundOpacity: 0.45, blur: 2 }}
        styles={{
          content: { backgroundColor: "var(--card)" },
          header: { backgroundColor: "var(--card)" },
          body: { backgroundColor: "var(--card)" },
        }}
        title={
          <span className="text-[15px] font-semibold text-rose-700">
            Mise en quarantaine
          </span>
        }
      >
        {quarantineLot ? (
          <div className="space-y-3.5">
            <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-800">
              Lot <strong>{quarantineLot.numero_lot}</strong> (
              {quarantineLot.produit_designation}) ·{" "}
              <strong>{quarantineLot.quantite_restante} unités</strong> seront
              déduites du stock commercial.
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                Motif du blocage
              </label>
              <Textarea
                rows={3}
                value={quarantineMotif}
                onChange={(e) => setQuarantineMotif(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setQuarantineLot(null)}
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={handleQuarantineConfirm}
                disabled={isPending}
              >
                Confirmer la quarantaine
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <NouveauLotModal
        opened={lotModalOpen}
        onClose={() => setLotModalOpen(false)}
        branches={branches}
        products={products}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Nouveau lot enregistré.",
          });
          router.refresh();
        }}
      />

      <NouvelleSerieModal
        opened={serieModalOpen}
        onClose={() => setSerieModalOpen(false)}
        branches={branches}
        products={products}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Numéro de série enregistré.",
          });
          router.refresh();
        }}
      />
    </div>
  );
}
