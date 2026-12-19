"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FileText,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Store,
} from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { Panel } from "@/components/app-ui/panel";
import { StatusPill, type StatusTone } from "@/components/app-ui/status-pill";
import { RevenueTrendChart } from "@/components/dashboard/revenue-trend-chart";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  type DashboardData,
  type DashboardLayoutConfig,
  type DashboardWidgetId,
} from "@/components/dashboard/types";
import { cn, formatCurrency } from "@/lib/utils";

const STORAGE_PREFIX = "haloui_dashboard_layout_v1_";

function statusTone(status: "brouillon" | "valide" | "imprime"): StatusTone {
  if (status === "imprime") return "success";
  if (status === "valide") return "info";
  return "warning";
}

function readStoredLayout(companyId: number): DashboardLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_DASHBOARD_LAYOUT;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${companyId}`);
    if (!raw) return DEFAULT_DASHBOARD_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<DashboardLayoutConfig>;
    const validIds = DEFAULT_DASHBOARD_LAYOUT.order;
    const order = Array.isArray(parsed.order)
      ? [
          ...parsed.order.filter((id): id is DashboardWidgetId =>
            validIds.includes(id as DashboardWidgetId),
          ),
          ...validIds.filter((id) => !parsed.order?.includes(id)),
        ]
      : validIds;
    const hidden = Array.isArray(parsed.hidden)
      ? parsed.hidden.filter((id): id is DashboardWidgetId =>
          validIds.includes(id as DashboardWidgetId),
        )
      : [];
    return {
      order,
      hidden,
      compact: Boolean(parsed.compact),
    };
  } catch {
    return DEFAULT_DASHBOARD_LAYOUT;
  }
}

export function DashboardClient({ data }: { data: DashboardData }) {
  const { locale, features, kpis, branches, recentDocuments, dailyTrend, labels } = data;
  const isAr = locale === "ar";

  const [layout, setLayout] = React.useState<DashboardLayoutConfig>(DEFAULT_DASHBOARD_LAYOUT);
  const [customizing, setCustomizing] = React.useState(false);

  React.useEffect(() => {
    setLayout(readStoredLayout(data.companyId));
  }, [data.companyId]);

  const updateLayout = React.useCallback(
    (next: DashboardLayoutConfig) => {
      setLayout(next);
      try {
        window.localStorage.setItem(
          `${STORAGE_PREFIX}${data.companyId}`,
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [data.companyId],
  );

  const toggleWidget = (id: DashboardWidgetId) => {
    const isHidden = layout.hidden.includes(id);
    const hidden = isHidden
      ? layout.hidden.filter((item) => item !== id)
      : [...layout.hidden, id];
    updateLayout({ ...layout, hidden });
  };

  const moveWidget = (id: DashboardWidgetId, delta: -1 | 1) => {
    const idx = layout.order.indexOf(id);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= layout.order.length) return;
    const order = [...layout.order];
    [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
    updateLayout({ ...layout, order });
  };

  const resetLayout = () => {
    updateLayout(DEFAULT_DASHBOARD_LAYOUT);
  };

  const isVisible = (id: DashboardWidgetId) => {
    if (layout.hidden.includes(id)) return false;
    if (id === "revenue_chart" && !features.chiffreAffaires) return false;
    if (id === "branches" && !features.chiffreAffaires) return false;
    return true;
  };

  // Build real, dynamic action items (zero fake data)
  const pendingBranches = branches.filter((b) => !b.closed);
  const attentionItems: Array<{
    key: string;
    title: string;
    meta: string;
    href: string;
    tone: StatusTone;
  }> = [];

  if (features.chiffreAffaires && pendingBranches.length > 0) {
    attentionItems.push({
      key: "pending-branches",
      title: isAr
        ? `${pendingBranches.length} محلات في انتظار الإغلاق`
        : `${pendingBranches.length} ${pendingBranches.length > 1 ? "caisses à clôturer" : "caisse à clôturer"}`,
      meta: pendingBranches.slice(0, 2).map((b) => b.name).join(", "),
      href: `/chiffre-affaires?tab=cloture&branch=${pendingBranches[0].id}&date=${data.todayIso}`,
      tone: "warning",
    });
  }

  if (kpis.draftsCount > 0) {
    attentionItems.push({
      key: "draft-docs",
      title: isAr
        ? `${kpis.draftsCount} وثائق مسودة`
        : `${kpis.draftsCount} ${kpis.draftsCount > 1 ? "brouillons à finaliser" : "brouillon à finaliser"}`,
      meta: isAr ? "الفواتير والدوڤيات" : "Devis & factures",
      href: features.factures ? "/factures" : "/devis",
      tone: "info",
    });
  }

  if (features.chiffreAffaires && pendingBranches.length === 0 && branches.length > 0) {
    attentionItems.push({
      key: "all-closed",
      title: isAr ? "جميع المحلات مسجلة اليوم" : "Toutes les caisses sont closes",
      meta: `${branches.length}/${branches.length}`,
      href: "/chiffre-affaires",
      tone: "success",
    });
  }

  const primaryHref = features.devis
    ? "/devis/new"
    : features.factures
      ? "/factures/new"
      : null;
  const primaryLabel = features.devis ? labels.newDevis : labels.newFacture;

  // Render individual widgets by ID
  const renderKpis = () => (
    <div
      key="kpis"
      className={cn(
        "grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4",
      )}
    >
      {features.chiffreAffaires ? (
        <KpiTile
          variant="featured"
          label={isAr ? "مداخيل اليوم" : "Recettes du jour"}
          value={formatCurrency(kpis.todayRevenue)}
          meta={`${kpis.branchesClosedCount}/${kpis.branchesTotalCount} ${
            isAr ? "محلات مسجلة" : "caisses closes"
          }`}
          href="/chiffre-affaires"
        />
      ) : null}

      {features.chiffreAffaires ? (
        <KpiTile
          label={isAr ? "مداخيل الشهر" : "Chiffre d'affaires du mois"}
          value={formatCurrency(kpis.monthRevenue)}
          meta={`${isAr ? "السنة:" : "Année :"} ${formatCurrency(kpis.yearRevenue)}`}
          href="/chiffre-affaires?tab=stats"
        />
      ) : null}

      <KpiTile
        label={isAr ? "الوثائق المسجلة" : "Documents"}
        value={String(kpis.documentsCount)}
        meta={
          kpis.draftsCount > 0
            ? `${kpis.draftsCount} ${isAr ? "مسودة" : kpis.draftsCount > 1 ? "brouillons" : "brouillon"}`
            : isAr
              ? "لا توجد مسودات"
              : "Aucun brouillon"
        }
        href={features.factures ? "/factures" : "/devis"}
      />

      <KpiTile
        label={isAr ? "الزبناء والمنتجات" : "Clients & produits"}
        value={String(kpis.clientsCount)}
        meta={`${kpis.productsCount} ${isAr ? "منتج" : "produits"}${
          features.personnel ? ` · ${kpis.employeesCount} ${isAr ? "عامل" : "employés"}` : ""
        }`}
        href={features.clients ? "/clients" : "/produits"}
      />
    </div>
  );

  const renderRevenueChart = () => (
    <Panel
      key="revenue_chart"
      title={isAr ? "تطور المداخيل هذا الشهر" : "Évolution du chiffre d'affaires"}
      subtitle={isAr ? "المجموع اليومي لكل المحلات" : "Total quotidien consolidé du mois en cours"}
      compact={layout.compact}
      action={
        <Link href="/chiffre-affaires?tab=stats" className="haloui-action-link">
          <span>{labels.viewAll}</span>
          <ArrowRight size={13} strokeWidth={1.8} className="haloui-action-arrow" />
        </Link>
      }
    >
      <RevenueTrendChart
        data={dailyTrend}
        emptyTitle={labels.emptyChartTitle}
        emptyDesc={labels.emptyChartDesc}
        compact={layout.compact}
      />
    </Panel>
  );

  const renderAttention = () => (
    <Panel
      key="attention"
      title={isAr ? "مهام اليوم" : "À traiter"}
      compact={layout.compact}
    >
      {attentionItems.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-[var(--surface-soft)] px-3.5 py-4 text-xs text-[var(--muted)]">
          <Check size={15} className="text-emerald-600" />
          <span>{isAr ? "كل شيء على ما يرام" : "Tout est à jour"}</span>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[var(--border)]">
          {attentionItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className="group flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 transition-colors hover:text-[var(--accent)]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StatusPill label={item.title} tone={item.tone} />
                </div>
                {item.meta ? (
                  <p className="mt-1 truncate text-xs text-[var(--muted)]">{item.meta}</p>
                ) : null}
              </div>
              <ArrowRight
                size={14}
                strokeWidth={1.7}
                className="haloui-action-arrow shrink-0 text-[var(--muted)] group-hover:text-[var(--accent)]"
              />
            </Link>
          ))}
        </div>
      )}
    </Panel>
  );

  const renderBranches = () => (
    <Panel
      key="branches"
      title={isAr ? "حالة المحلات اليوم" : "Magasins du jour"}
      compact={layout.compact}
      contentClassName="p-0"
      action={
        <Link href="/chiffre-affaires" className="haloui-action-link">
          <span>{labels.enterRevenue}</span>
          <ArrowRight size={13} strokeWidth={1.8} className="haloui-action-arrow" />
        </Link>
      }
    >
      {branches.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Store size={18} strokeWidth={1.6} />}
            title={isAr ? "لا توجد محلات" : "Aucun magasin actif"}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium text-[var(--muted)]">
                <th className="px-5 py-2.5 text-start">{isAr ? "المحل" : "Magasin"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "العنوان" : "Adresse"}</th>
                <th className="px-4 py-2.5 text-end">{isAr ? "مداخيل اليوم" : "Montant"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "الحالة" : "Statut"}</th>
                <th className="px-5 py-2.5 text-end">{isAr ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {branches.map((branch) => (
                <tr
                  key={branch.id}
                  className="transition-colors hover:bg-[var(--surface-soft)]"
                >
                  <td className="px-5 py-3 font-medium text-[var(--foreground)]">
                    {branch.name}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--muted)]">
                    {branch.address || "—"}
                  </td>
                  <td className="tabular-nums-lining px-4 py-3 text-end font-medium text-[var(--foreground)]">
                    <bdi dir="ltr">{formatCurrency(branch.todayAmount)}</bdi>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      label={
                        branch.closed
                          ? isAr ? "مسجل" : "Enregistré"
                          : isAr ? "في الانتظار" : "En attente"
                      }
                      tone={branch.closed ? "success" : "neutral"}
                    />
                  </td>
                  <td className="px-5 py-3 text-end">
                    <Link
                      href={`/chiffre-affaires?tab=cloture&branch=${branch.id}&date=${data.todayIso}`}
                      className="haloui-action-link"
                    >
                      <span>{branch.closed ? (isAr ? "عرض" : "Voir") : (isAr ? "تسجيل" : "Pointer")}</span>
                      <ArrowRight size={13} strokeWidth={1.8} className="haloui-action-arrow" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );

  const renderRecentDocs = () => (
    <Panel
      key="recent_docs"
      title={isAr ? "آخر الوثائق" : "Documents récents"}
      compact={layout.compact}
      contentClassName={recentDocuments.length === 0 ? undefined : "p-0"}
      action={
        <Link
          href={features.factures ? "/factures" : "/devis"}
          className="haloui-action-link"
        >
          <span>{labels.viewAll}</span>
          <ArrowRight size={13} strokeWidth={1.8} className="haloui-action-arrow" />
        </Link>
      }
    >
      {recentDocuments.length === 0 ? (
        <EmptyState
          icon={<FileText size={18} strokeWidth={1.6} />}
          title={labels.emptyDocsTitle}
          description={labels.emptyDocsDesc}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium text-[var(--muted)]">
                <th className="px-5 py-2.5 text-start">{isAr ? "الرقم" : "Numéro"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "العميل" : "Client"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "المحل" : "Magasin"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "التاريخ" : "Date"}</th>
                <th className="px-4 py-2.5 text-end">{isAr ? "المجموع" : "Total TTC"}</th>
                <th className="px-5 py-2.5 text-start">{isAr ? "الحالة" : "Statut"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {recentDocuments.map((doc) => (
                <tr
                  key={doc.id}
                  className="transition-colors hover:bg-[var(--surface-soft)]"
                >
                  <td className="whitespace-nowrap px-5 py-3">
                    <Link
                      href={`/${doc.slug}/${doc.id}/edit`}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      {doc.typeLabel} #{doc.numero}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[var(--foreground)]">{doc.partyName}</td>
                  <td className="px-4 py-3 text-xs text-[var(--muted)]">{doc.branchName}</td>
                  <td className="tabular-nums-lining whitespace-nowrap px-4 py-3 text-xs text-[var(--muted)]">
                    <bdi dir="ltr">{doc.dateFormatted}</bdi>
                  </td>
                  <td className="tabular-nums-lining whitespace-nowrap px-4 py-3 text-end font-medium text-[var(--foreground)]">
                    <bdi dir="ltr">{formatCurrency(doc.totalTtc)}</bdi>
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill label={doc.statusLabel} tone={statusTone(doc.status)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );

  // Pair revenue_chart + attention into an 8/4 grid if they sit adjacent
  const renderOrderedWidgets = () => {
    const visibleOrder = layout.order.filter(isVisible);
    const nodes: React.ReactNode[] = [];
    let staggerIdx = 0;

    const wrap = (key: string, node: React.ReactNode) => {
      staggerIdx += 1;
      return (
        <div
          key={key}
          className="motion-enter"
          style={{ ["--stagger-delay" as string]: `${staggerIdx * 55}ms` }}
        >
          {node}
        </div>
      );
    };

    for (let i = 0; i < visibleOrder.length; i += 1) {
      const id = visibleOrder[i];
      const next = visibleOrder[i + 1];

      if (
        (id === "revenue_chart" && next === "attention") ||
        (id === "attention" && next === "revenue_chart")
      ) {
        nodes.push(
          wrap(
            "chart-attention-row",
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className={id === "revenue_chart" ? "lg:col-span-8" : "lg:col-span-4"}>
                {id === "revenue_chart" ? renderRevenueChart() : renderAttention()}
              </div>
              <div className={next === "revenue_chart" ? "lg:col-span-8" : "lg:col-span-4"}>
                {next === "revenue_chart" ? renderRevenueChart() : renderAttention()}
              </div>
            </div>,
          ),
        );
        i += 1;
        continue;
      }

      if (id === "kpis") nodes.push(wrap("kpis", renderKpis()));
      else if (id === "revenue_chart") nodes.push(wrap("revenue_chart", renderRevenueChart()));
      else if (id === "attention") nodes.push(wrap("attention", renderAttention()));
      else if (id === "branches") nodes.push(wrap("branches", renderBranches()));
      else if (id === "recent_docs") nodes.push(wrap("recent_docs", renderRecentDocs()));
    }

    return nodes;
  };

  return (
    <div className={cn("flex flex-col", layout.compact ? "gap-3.5" : "gap-5")}>
      {/* Minimal Header Bar */}
      <header className="motion-enter flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--foreground)]">
            {labels.title}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {data.companyName} · {data.todayFormatted}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomizing((v) => !v)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors active:scale-[0.98]",
              customizing
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--surface-soft)]",
            )}
          >
            <SlidersHorizontal size={14} strokeWidth={1.7} />
            <span>{labels.customize}</span>
          </button>

          {primaryHref ? (
            <Link
              href={primaryHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.12)] transition-[filter,transform] duration-150 hover:brightness-[1.06] active:scale-[0.98]"
            >
              <Plus size={14} strokeWidth={2} />
              <span>{primaryLabel}</span>
            </Link>
          ) : null}
        </div>
      </header>

      {/* Inline Customization Panel (No Heavy Modal) */}
      {customizing ? (
        <section className="haloui-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--foreground)]">
              {labels.customize}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateLayout({ ...layout, compact: !layout.compact })}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  layout.compact
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]",
                )}
              >
                {labels.densityCompact}
              </button>
              <button
                type="button"
                onClick={resetLayout}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--muted-strong)] transition-colors hover:bg-[var(--surface-soft)]"
              >
                <RotateCcw size={12} strokeWidth={1.7} />
                <span>{labels.resetLayout}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {layout.order.map((id, idx) => {
              const hidden = layout.hidden.includes(id);
              return (
                <div
                  key={id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors",
                    hidden
                      ? "border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)]"
                      : "border-[var(--border-strong)] bg-[var(--card)] text-[var(--foreground)]",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleWidget(id)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-start font-medium"
                  >
                    {hidden ? (
                      <EyeOff size={13} className="shrink-0 text-[var(--muted)]" />
                    ) : (
                      <Eye size={13} className="shrink-0 text-[var(--accent)]" />
                    )}
                    <span className="truncate">{labels.widgets[id]}</span>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWidget(id, -1)}
                      aria-label="Move up"
                      className="rounded p-1 text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)] disabled:opacity-30"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === layout.order.length - 1}
                      onClick={() => moveWidget(id, 1)}
                      aria-label="Move down"
                      className="rounded p-1 text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)] disabled:opacity-30"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Ordered Widgets */}
      {renderOrderedWidgets()}
    </div>
  );
}
