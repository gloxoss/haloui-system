"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu } from "@mantine/core";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Eye,
  MoreVertical,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  Warehouse,
  X,
  XCircle,
} from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { StatusPill, type StatusTone } from "@/components/app-ui/status-pill";
import { InventaireComptageView } from "@/components/inventaires/inventaire-comptage-view";
import { InventaireSessionModal } from "@/components/inventaires/inventaire-session-modal";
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
import { annulerInventaireAction } from "@/app/actions";
import {
  INVENTAIRE_STATUT_LABELS,
  INVENTAIRE_TYPE_LABELS,
} from "@/lib/constants";
import {
  type BranchRecord,
  type InventaireKPIs,
  type InventaireRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  inventaires: InventaireRecord[];
  kpis: InventaireKPIs;
  branches: BranchRecord[];
  currentBranchId?: number;
};

function getStatusTone(statut: string): StatusTone {
  if (statut === "cloture") return "success";
  if (statut === "en_cours") return "info";
  if (statut === "annule") return "danger";
  return "neutral";
}

export function InventairesManager({
  inventaires,
  kpis,
  branches,
  currentBranchId,
}: Props) {
  void currentBranchId;
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [bannerMessage, setBannerMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [sessionModalOpen, setSessionModalOpen] = React.useState(false);
  const [activeInventaireId, setActiveInventaireId] = React.useState<
    number | null
  >(null);

  // Default to "all" so active sessions across any depot are visible immediately
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [branchFilter, setBranchFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const activeInventaire = React.useMemo(() => {
    if (!activeInventaireId) return null;
    return inventaires.find((inv) => inv.id === activeInventaireId) || null;
  }, [activeInventaireId, inventaires]);

  const counts = React.useMemo(
    () => ({
      all: inventaires.length,
      en_cours: inventaires.filter((i) => i.statut === "en_cours").length,
      cloture: inventaires.filter((i) => i.statut === "cloture").length,
      annule: inventaires.filter((i) => i.statut === "annule").length,
    }),
    [inventaires]
  );

  const filteredInventaires = React.useMemo(() => {
    return inventaires.filter((inv) => {
      if (statusFilter !== "all" && inv.statut !== statusFilter) return false;
      if (branchFilter !== "all" && String(inv.branch_id) !== branchFilter)
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          inv.numero?.toLowerCase().includes(q) ||
          inv.titre?.toLowerCase().includes(q) ||
          inv.branch_name?.toLowerCase().includes(q) ||
          inv.critere_filtre?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [inventaires, statusFilter, branchFilter, searchQuery]);

  const handleAnnuler = (id: number, numero: string) => {
    if (
      !window.confirm(
        `Annuler la session d'inventaire ${numero} ? Aucun ajustement ne sera appliqué.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await annulerInventaireAction(id);
      if (res.success) {
        setBannerMessage({
          type: "success",
          text: `Inventaire ${numero} annulé.`,
        });
        router.refresh();
      } else {
        setBannerMessage({
          type: "error",
          text: res.error || "Échec de l'annulation.",
        });
      }
    });
  };

  if (activeInventaire) {
    return (
      <InventaireComptageView
        inventaire={activeInventaire}
        onBack={() => setActiveInventaireId(null)}
        onRefresh={() => router.refresh()}
      />
    );
  }

  const statusTabs = [
    { value: "all", label: `Tous (${counts.all})` },
    { value: "en_cours", label: `En cours (${counts.en_cours})` },
    { value: "cloture", label: `Clôturés (${counts.cloture})` },
    { value: "annule", label: `Annulés (${counts.annule})` },
  ];

  const ecartFormatted =
    kpis.totalValeurEcartsMAD > 0
      ? `+${kpis.totalValeurEcartsMAD.toFixed(2)} DH`
      : `${kpis.totalValeurEcartsMAD.toFixed(2)} DH`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
      <PageHeading
        title="Inventaires"
        description="Comptages physiques par rayon, famille ou dépôt avec calcul automatique des écarts."
        actions={
          <Button
            type="button"
            variant="primary"
            onClick={() => setSessionModalOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Nouvel inventaire
          </Button>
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
          label="En cours"
          value={`${kpis.sessionsEnCours}`}
          meta="Session(s) active(s) de comptage"
        />
        <KpiTile
          label="Clôturés"
          value={`${kpis.sessionsCloturees}`}
          meta="Validés & intégrés au stock"
        />
        <KpiTile
          label="Conformité"
          value={`${kpis.tauxConformiteMoyen}%`}
          meta="Taux moyen théorique / réel"
        />
        <KpiTile
          label="Écart net (HT)"
          value={ecartFormatted}
          meta={`Cumul : ${kpis.totalEcartsQuantite} unité(s)`}
        />
      </div>

      {/* Filters & Sessions Panel */}
      <section className="haloui-card motion-enter overflow-hidden p-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="clinicos-segmented w-full overflow-x-auto lg:w-auto">
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  data-active={statusFilter === tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className="clinicos-segmented-tab whitespace-nowrap px-3"
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {branches.length > 1 ? (
                <Select value={branchFilter} onValueChange={setBranchFilter}>
                  <SelectTrigger className="w-full sm:w-[210px]">
                    <SelectValue placeholder="Tous les dépôts">
                      {branchFilter === "all"
                        ? "Tous les dépôts"
                        : branches.find((b) => String(b.id) === branchFilter)?.name ||
                          "Tous les dépôts"}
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
              ) : null}

              <div className="relative w-full sm:w-[260px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Numéro, rayon, titre..."
                  className="pl-8 pr-8"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {filteredInventaires.length === 0 ? (
            <div className="pt-2">
              <EmptyState
                icon={<Boxes className="h-4.5 w-4.5" />}
                title="Aucune session d'inventaire trouvée"
                description="Lancez un inventaire par rayon, famille ou dépôt complet pour démarrer."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => setSessionModalOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Créer une session
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
              <table className="w-full min-w-[820px] border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                    <th className="px-3.5 py-2.5 text-left">N° & Date</th>
                    <th className="px-3 py-2.5 text-left">Session</th>
                    <th className="px-3 py-2.5 text-left">Dépôt</th>
                    <th className="px-3 py-2.5 text-left">Avancement</th>
                    <th className="px-3 py-2.5 text-right">Écarts</th>
                    <th className="px-3 py-2.5 text-left">Statut</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]/70">
                  {filteredInventaires.map((inv) => {
                    const typeConfig = INVENTAIRE_TYPE_LABELS[
                      inv.type_inventaire
                    ] || { label: inv.type_inventaire };
                    const statutConfig = INVENTAIRE_STATUT_LABELS[
                      inv.statut
                    ] || { label: inv.statut };
                    const progressPct =
                      inv.total_articles > 0
                        ? Math.round(
                            (inv.total_comptes / inv.total_articles) * 100
                          )
                        : 0;

                    return (
                      <tr
                        key={inv.id}
                        className="transition-colors hover:bg-[var(--surface-soft)]/70"
                      >
                        <td className="whitespace-nowrap px-3.5 py-2.5">
                          <div className="tabular-nums-lining font-semibold text-[var(--accent)]">
                            {inv.numero}
                          </div>
                          <div className="tabular-nums-lining text-[11px] text-[var(--muted)]">
                            {inv.date_debut
                              ? new Date(inv.date_debut).toLocaleDateString(
                                  "fr-FR"
                                )
                              : "—"}
                          </div>
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[var(--foreground)]">
                            {inv.titre}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted)]">
                            <span>{typeConfig.label}</span>
                            {inv.critere_filtre ? (
                              <span>· {inv.critere_filtre}</span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-3 py-2.5">
                          <span className="inline-flex items-center gap-1.5 text-[var(--foreground)]">
                            <Warehouse className="h-3.5 w-3.5 text-[var(--muted)]" />
                            {inv.branch_name || "Dépôt principal"}
                          </span>
                        </td>

                        <td className="min-w-[150px] px-3 py-2.5">
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="tabular-nums-lining text-[var(--muted)]">
                              {inv.total_comptes}/{inv.total_articles}
                            </span>
                            <span className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                              {progressPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-300",
                                progressPct === 100
                                  ? "bg-emerald-500"
                                  : "bg-[var(--accent)]"
                              )}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          {inv.total_comptes === 0 ? (
                            <span className="text-[11px] text-[var(--muted)]">
                              En attente
                            </span>
                          ) : inv.total_ecarts_qte === 0 ? (
                            <StatusPill tone="success" label="0 écart" />
                          ) : (
                            <div>
                              <div
                                className={cn(
                                  "tabular-nums-lining font-semibold",
                                  inv.total_ecarts_qte > 0
                                    ? "text-emerald-600"
                                    : "text-rose-600"
                                )}
                              >
                                {inv.total_ecarts_qte > 0
                                  ? `+${inv.total_ecarts_qte}`
                                  : inv.total_ecarts_qte}{" "}
                                u
                              </div>
                              <div className="tabular-nums-lining text-[11px] text-[var(--muted)]">
                                {inv.total_valeur_ecart_ht > 0
                                  ? `+${inv.total_valeur_ecart_ht.toFixed(2)}`
                                  : inv.total_valeur_ecart_ht.toFixed(2)}{" "}
                                DH
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-2.5">
                          <StatusPill
                            tone={getStatusTone(inv.statut)}
                            label={statutConfig.label}
                          />
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {inv.statut === "en_cours" ? (
                              <Button
                                type="button"
                                variant="primary"
                                onClick={() => setActiveInventaireId(inv.id)}
                                className="h-8 px-2.5 text-[11.5px]"
                              >
                                <ScanBarcode className="h-3.5 w-3.5" />
                                Compter
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setActiveInventaireId(inv.id)}
                                className="h-8 px-2.5 text-[11.5px]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Consulter
                              </Button>
                            )}

                            <Link
                              href={`/print/inventaire/${inv.id}`}
                              target="_blank"
                              title="Imprimer feuille ou PV"
                              className="motion-press inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--accent)]/40 hover:text-[var(--foreground)]"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </Link>

                            {inv.statut === "en_cours" ? (
                              <Menu position="bottom-end" shadow="md">
                                <Menu.Target>
                                  <button
                                    type="button"
                                    aria-label="Plus d'actions"
                                    className="motion-press inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
                                  >
                                    <MoreVertical className="h-3.5 w-3.5" />
                                  </button>
                                </Menu.Target>
                                <Menu.Dropdown>
                                  <Menu.Item
                                    color="red"
                                    leftSection={<XCircle size={14} />}
                                    disabled={isPending}
                                    onClick={() =>
                                      handleAnnuler(inv.id, inv.numero)
                                    }
                                  >
                                    Annuler cet inventaire
                                  </Menu.Item>
                                </Menu.Dropdown>
                              </Menu>
                            ) : null}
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

      <InventaireSessionModal
        opened={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        branches={branches}
        onSuccess={() => {
          setBannerMessage({
            type: "success",
            text: "Nouvelle session créée. Vous pouvez démarrer le comptage.",
          });
          router.refresh();
        }}
      />
    </div>
  );
}
