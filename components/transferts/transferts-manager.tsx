"use client";

import * as React from "react";
import Link from "next/link";
import { Menu } from "@mantine/core";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Eye,
  FileText,
  MoreVertical,
  PackageCheck,
  Plus,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Truck,
  Warehouse,
  X,
  XCircle,
} from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { StatusPill } from "@/components/app-ui/status-pill";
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
import { ReceptionModal } from "@/components/transferts/reception-modal";
import { StockOverviewDrawer } from "@/components/transferts/stock-overview-drawer";
import { TransfertModal } from "@/components/transferts/transfert-modal";
import {
  annulerStockTransfertAction,
  expedierStockTransfertAction,
} from "@/app/actions";
import {
  type BranchRecord,
  type ProductRecord,
  type StockDepotRecord,
  type StockTransfertKPIs,
  type StockTransfertRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  transferts: StockTransfertRecord[];
  kpis: StockTransfertKPIs;
  branches: BranchRecord[];
  products: ProductRecord[];
  allStocks: StockDepotRecord[];
  currentBranchId?: number;
};

export function TransfertsManager({
  transferts,
  kpis,
  branches,
  products,
  allStocks,
  currentBranchId,
}: Props) {
  const [isPending, startTransition] = React.useTransition();
  const [bannerMessage, setBannerMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [transfertModalOpen, setTransfertModalOpen] = React.useState(false);
  const [transfertToEdit, setTransfertToEdit] =
    React.useState<StockTransfertRecord | null>(null);

  const [receptionModalOpen, setReceptionModalOpen] = React.useState(false);
  const [transfertToReceive, setTransfertToReceive] =
    React.useState<StockTransfertRecord | null>(null);

  const [stockDrawerOpen, setStockDrawerOpen] = React.useState(false);

  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [sourceFilter, setSourceFilter] = React.useState<string>("all");
  const [destinationFilter, setDestinationFilter] = React.useState<string>("all");

  const counts = React.useMemo(
    () => ({
      all: transferts.length,
      en_transit: transferts.filter((t) => t.statut === "en_transit").length,
      brouillon: transferts.filter((t) => t.statut === "brouillon").length,
      recu: transferts.filter((t) => t.statut === "recu").length,
      annule: transferts.filter((t) => t.statut === "annule").length,
    }),
    [transferts]
  );

  const filteredTransferts = React.useMemo(() => {
    return transferts.filter((t) => {
      if (statusFilter !== "all" && t.statut !== statusFilter) return false;
      if (sourceFilter !== "all" && String(t.source_branch_id) !== sourceFilter)
        return false;
      if (
        destinationFilter !== "all" &&
        String(t.destination_branch_id) !== destinationFilter
      )
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          t.numero?.toLowerCase().includes(q) ||
          t.chauffeur_nom?.toLowerCase().includes(q) ||
          t.vehicule_matricule?.toLowerCase().includes(q) ||
          t.notes?.toLowerCase().includes(q) ||
          t.source_branch_name?.toLowerCase().includes(q) ||
          t.destination_branch_name?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [transferts, statusFilter, sourceFilter, destinationFilter, searchQuery]);

  const handleOpenNew = () => {
    setTransfertToEdit(null);
    setTransfertModalOpen(true);
  };

  const handleOpenEdit = (transfert: StockTransfertRecord) => {
    setTransfertToEdit(transfert);
    setTransfertModalOpen(true);
  };

  const handleOpenReceive = (transfert: StockTransfertRecord) => {
    setTransfertToReceive(transfert);
    setReceptionModalOpen(true);
  };

  const handleQuickExpedier = (transfert: StockTransfertRecord) => {
    startTransition(async () => {
      const res = await expedierStockTransfertAction(transfert.id, {
        chauffeurNom: transfert.chauffeur_nom,
        vehiculeMatricule: transfert.vehicule_matricule,
        bonTransportRef: transfert.bon_transport_ref,
      });

      if (res.success) {
        setBannerMessage({
          type: "success",
          text: `Bon ${transfert.numero} expédié vers ${transfert.destination_branch_name}.`,
        });
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Impossible d'expédier ce transfert.",
        });
      }
    });
  };

  const handleAnnuler = (transfert: StockTransfertRecord) => {
    if (
      !window.confirm(
        `Annuler le bon de transfert ${transfert.numero} et réintégrer le stock ?`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await annulerStockTransfertAction(transfert.id);
      if (res.success) {
        setBannerMessage({
          type: "success",
          text: `Bon ${transfert.numero} annulé avec réintégration du stock.`,
        });
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Impossible d'annuler ce transfert.",
        });
      }
    });
  };

  const statusTabs = [
    { value: "all", label: `Tous (${counts.all})` },
    { value: "en_transit", label: `En transit (${counts.en_transit})` },
    { value: "brouillon", label: `Brouillons (${counts.brouillon})` },
    { value: "recu", label: `Réceptionnés (${counts.recu})` },
    { value: "annule", label: `Annulés (${counts.annule})` },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
      {/* Header */}
      <PageHeading
        title="Transferts Inter-Dépôts"
        description="Bons de transfert entre magasins avec contrôle physique à la réception."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStockDrawerOpen(true)}
            >
              <Warehouse className="h-3.5 w-3.5" />
              Stocks dépôts
            </Button>
            <Button type="button" variant="primary" onClick={handleOpenNew}>
              <Plus className="h-3.5 w-3.5" />
              Nouveau transfert
            </Button>
          </div>
        }
      />

      {/* Action Banner */}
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
            aria-label="Fermer"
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
          label="En transit"
          value={`${kpis.enTransitCount}`}
          meta={`${kpis.enTransitArticlesCount} pièces en route`}
        />
        <KpiTile
          label="À réceptionner"
          value={`${kpis.enAttenteReceptionCount}`}
          meta="Contrôle physique requis"
        />
        <KpiTile
          label="Clôturés"
          value={`${kpis.recusCount}`}
          meta={`${kpis.recusConformesCount} conformes à 100%`}
        />
        <KpiTile
          label="Conformité"
          value={`${kpis.tauxConformite}%`}
          meta={
            kpis.totalPiecesManquantes > 0
              ? `${kpis.totalPiecesManquantes} pièce(s) manquante(s)`
              : "Aucune perte signalée"
          }
        />
      </div>

      {/* Filters + Ledger Table */}
      <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          {/* Top bar: Segmented Status Tabs + Branch Selects */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="clinicos-segmented w-full overflow-x-auto lg:w-auto"
              role="tablist"
            >
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.value}
                  data-active={statusFilter === tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className="clinicos-segmented-tab whitespace-nowrap px-3"
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-full sm:w-[210px]">
                  <SelectValue placeholder="Dépôt source">
                    {sourceFilter === "all"
                      ? "Tous dépôts source"
                      : `De : ${branches.find((b) => String(b.id) === sourceFilter)?.name ?? ""}`}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous dépôts source</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      De : {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={destinationFilter}
                onValueChange={setDestinationFilter}
              >
                <SelectTrigger className="w-full sm:w-[210px]">
                  <SelectValue placeholder="Dépôt arrivée">
                    {destinationFilter === "all"
                      ? "Tous dépôts arrivée"
                      : `Vers : ${branches.find((b) => String(b.id) === destinationFilter)?.name ?? ""}`}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous dépôts arrivée</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      Vers : {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par N° BT, chauffeur, matricule, dépôt..."
              className="pl-9 pr-8"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Effacer"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Table */}
          {filteredTransferts.length === 0 ? (
            <div className="pt-2">
              <EmptyState
                icon={<Boxes className="h-4.5 w-4.5" />}
                title="Aucun bon de transfert trouvé"
                description="Ajustez vos filtres ou créez un nouveau bon de transfert."
                action={
                  <Button type="button" variant="secondary" onClick={handleOpenNew}>
                    <Plus className="h-3.5 w-3.5" />
                    Nouveau transfert
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
              <table className="w-full min-w-[780px] border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                    <th className="px-3.5 py-2.5 text-left">N° Bon & Date</th>
                    <th className="px-3 py-2.5 text-left">Itinéraire</th>
                    <th className="px-3 py-2.5 text-left">Statut</th>
                    <th className="px-3 py-2.5 text-left">Transport</th>
                    <th className="px-3 py-2.5 text-right">Quantités</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/70">
                  {filteredTransferts.map((t) => {
                    const isDraft = t.statut === "brouillon";
                    const isTransit = t.statut === "en_transit";
                    const isRecu = t.statut === "recu";
                    const isAnnule = t.statut === "annule";
                    const ecart = Number(t.total_ecart || 0);

                    return (
                      <tr
                        key={t.id}
                        className="transition-colors hover:bg-[var(--surface-soft)]/70"
                      >
                        <td className="whitespace-nowrap px-3.5 py-2.5">
                          <div className="tabular-nums-lining font-semibold text-[var(--accent)]">
                            {t.numero}
                          </div>
                          <div className="tabular-nums-lining text-[11px] text-[var(--muted)]">
                            {t.date_transfert}
                          </div>
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-[var(--foreground)]">
                            <span className="max-w-[160px] truncate">
                              {t.source_branch_name || "Origine"}
                            </span>
                            <ArrowRight className="h-3 w-3 shrink-0 text-[var(--muted)]" />
                            <span className="max-w-[160px] truncate">
                              {t.destination_branch_name || "Arrivée"}
                            </span>
                          </div>
                          {t.notes ? (
                            <p className="mt-0.5 max-w-[320px] truncate text-[11px] text-[var(--muted)]">
                              {t.notes}
                            </p>
                          ) : null}
                        </td>

                        <td className="px-3 py-2.5">
                          {isDraft ? (
                            <StatusPill tone="neutral" label="Brouillon" />
                          ) : isTransit ? (
                            <StatusPill tone="info" label="En transit" />
                          ) : isRecu ? (
                            <StatusPill tone="success" label="Réceptionné" />
                          ) : (
                            <StatusPill tone="danger" label="Annulé" />
                          )}
                        </td>

                        <td className="px-3 py-2.5">
                          {t.chauffeur_nom ? (
                            <div>
                              <div className="font-medium text-[var(--foreground)]">
                                {t.chauffeur_nom}
                              </div>
                              {t.vehicule_matricule ? (
                                <div className="text-[11px] text-[var(--muted)]">
                                  {t.vehicule_matricule}
                                </div>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-[var(--muted)]">Non assigné</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <div className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                            {t.total_quantite_expediee} exp.
                          </div>
                          {isRecu ? (
                            <div
                              className={cn(
                                "tabular-nums-lining text-[11px]",
                                ecart < 0
                                  ? "font-medium text-rose-600"
                                  : "text-emerald-600"
                              )}
                            >
                              {t.total_quantite_recue} reçus
                              {ecart < 0 ? ` (${ecart})` : ""}
                            </div>
                          ) : isTransit ? (
                            <div className="text-[11px] text-[var(--muted)]">
                              En cours
                            </div>
                          ) : null}
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {isDraft ? (
                              <Button
                                type="button"
                                variant="primary"
                                onClick={() => handleQuickExpedier(t)}
                                disabled={isPending}
                                className="h-8 px-2.5 text-[11.5px]"
                              >
                                <Send className="h-3 w-3" />
                                Expédier
                              </Button>
                            ) : null}

                            {isTransit ? (
                              <Button
                                type="button"
                                variant="primary"
                                onClick={() => handleOpenReceive(t)}
                                className="h-8 px-2.5 text-[11.5px]"
                              >
                                <PackageCheck className="h-3.5 w-3.5" />
                                Réceptionner
                              </Button>
                            ) : null}

                            <Link
                              href={`/print/bon-transfert/${t.id}`}
                              target="_blank"
                              title="Imprimer le bon de transfert"
                              className="motion-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] transition-colors hover:border-[var(--accent)]/40 hover:text-[var(--foreground)]"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </Link>

                            <Menu shadow="md" width={180} position="bottom-end">
                              <Menu.Target>
                                <button
                                  type="button"
                                  aria-label="Plus d'actions"
                                  className="motion-press inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                              </Menu.Target>
                              <Menu.Dropdown>
                                {isDraft ? (
                                  <Menu.Item
                                    leftSection={<FileText size={14} />}
                                    onClick={() => handleOpenEdit(t)}
                                  >
                                    Modifier
                                  </Menu.Item>
                                ) : null}
                                {isRecu ? (
                                  <Menu.Item
                                    leftSection={<Eye size={14} />}
                                    onClick={() => handleOpenReceive(t)}
                                  >
                                    Rapport réception
                                  </Menu.Item>
                                ) : null}
                                {!isRecu && !isAnnule ? (
                                  <Menu.Item
                                    color="red"
                                    leftSection={<XCircle size={14} />}
                                    onClick={() => handleAnnuler(t)}
                                    disabled={isPending}
                                  >
                                    Annuler le transfert
                                  </Menu.Item>
                                ) : null}
                              </Menu.Dropdown>
                            </Menu>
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

      {/* Modals */}
      <TransfertModal
        opened={transfertModalOpen}
        onClose={() => setTransfertModalOpen(false)}
        transfertToEdit={transfertToEdit}
        branches={branches}
        products={products}
        currentBranchId={currentBranchId}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Le bon de transfert a été enregistré avec succès.",
          });
        }}
      />

      <ReceptionModal
        opened={receptionModalOpen}
        onClose={() => setReceptionModalOpen(false)}
        transfert={transfertToReceive}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "La réception a été confirmée et le stock a été mis à jour.",
          });
        }}
      />

      <StockOverviewDrawer
        opened={stockDrawerOpen}
        onClose={() => setStockDrawerOpen(false)}
        branches={branches}
        allStocks={allStocks}
        onStockUpdated={() => {
          setBannerMessage({
            type: "success",
            text: "Le stock a été ajusté avec succès.",
          });
        }}
      />
    </div>
  );
}
