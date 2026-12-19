"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, FileSpreadsheet, TrendingDown, Wallet } from "lucide-react";

import { Panel } from "@/components/app-ui/panel";
import { DailyClosingForm } from "@/components/caisse/daily-closing-form";
import { SortiesCaisseManager } from "@/components/caisse/sorties-caisse-manager";
import { RevenueCharts } from "@/components/revenue-charts";
import { RevenueGrid } from "@/components/revenue-grid";
import { useTranslation } from "@/lib/i18n";
import type {
  BranchRecord,
  CashDaySummary,
  RevenueDailyPoint,
  RevenueGridRow,
  RevenueMonthlyBranchPoint,
  SortieCaisseRecord,
} from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

type TabId = "cloture" | "grille" | "sorties" | "stats";

export function CaisseTabsView({
  month,
  branches,
  table,
  sorties,
  daySummary,
  systemSaleTotal = 0,
  initialTab = "cloture",
  initialBranchId,
  initialDate,
  chartsDaily,
  chartsMonthlyByBranch,
  pivot,
  paymentMethods,
  sortiesTotal = 0,
  netCaisse = 0,
  bestDay,
  avgDaily = 0,
  bestBranch,
}: {
  month: string;
  branches: BranchRecord[];
  table: RevenueGridRow[];
  sorties: SortieCaisseRecord[];
  daySummary?: CashDaySummary;
  systemSaleTotal?: number;
  initialTab?: string;
  initialBranchId?: number;
  initialDate?: string;
  chartsDaily: RevenueDailyPoint[];
  chartsMonthlyByBranch: RevenueMonthlyBranchPoint[];
  pivot: RevenueMonthlyBranchPoint[];
  paymentMethods?: {
    especes: number;
    carte: number;
    cheque: number;
    virement: number;
  };
  sortiesTotal?: number;
  netCaisse?: number;
  bestDay?: { date: string; total: number };
  avgDaily?: number;
  bestBranch?: { name?: string; total?: number };
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale } = useTranslation();
  const isAr = locale === "ar";
  const activeTab = (searchParams.get("tab") || initialTab || "cloture") as TabId;

  const tabs: Array<{
    id: TabId;
    label: string;
    icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
    count?: number;
  }> = [
    { id: "cloture", label: isAr ? "إغلاق اليوم" : "Clôture du jour", icon: Wallet },
    { id: "grille", label: isAr ? "السجل الشهري" : "Journal mensuel", icon: FileSpreadsheet },
    { id: "sorties", label: isAr ? "المصاريف" : "Dépenses", icon: TrendingDown, count: sorties.length },
    { id: "stats", label: isAr ? "الإحصائيات" : "Statistiques", icon: BarChart3 },
  ];

  const handleTabChange = (val: TabId) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", val);
    router.push(`/chiffre-affaires?${params.toString()}`);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ClinicOS Recessed Segmented Trough */}
      <div>
        <div className="clinicos-segmented" role="tablist">
          {tabs.map(({ id, label, icon: Icon, count }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active ? "true" : "false"}
                onClick={() => handleTabChange(id)}
                className="clinicos-segmented-tab"
              >
                <Icon size={14} strokeWidth={active ? 1.9 : 1.6} />
                <span>{label}</span>
                {typeof count === "number" && count > 0 ? (
                  <span className="tabular-nums-lining rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-[var(--accent)]">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Active Panel */}
      {activeTab === "cloture" ? (
        <div key="panel-cloture" className="motion-enter">
          <DailyClosingForm
            branches={branches}
            initialDate={initialDate}
            initialBranchId={initialBranchId}
            daySummary={daySummary}
            systemSaleTotal={systemSaleTotal}
          />
        </div>
      ) : null}

      {activeTab === "grille" ? (
        <div key="panel-grille" className="motion-enter">
          <RevenueGrid month={month} branches={branches} table={table} />
        </div>
      ) : null}

      {activeTab === "sorties" ? (
        <div key="panel-sorties" className="motion-enter">
          <SortiesCaisseManager branches={branches} sorties={sorties} currentMonth={month} />
        </div>
      ) : null}

      {activeTab === "stats" ? (
        <div key="panel-stats" className="motion-enter flex flex-col gap-4">
          <RevenueCharts
            daily={chartsDaily}
            monthlyByBranch={chartsMonthlyByBranch}
            paymentMethods={paymentMethods}
            sortiesTotal={sortiesTotal}
            netCaisse={netCaisse}
            bestDay={bestDay}
            avgDaily={avgDaily}
            bestBranch={bestBranch}
          />

          <Panel
            title={isAr ? "المداخيل حسب المحل والشهر" : "Recettes par magasin et par mois"}
            contentClassName="p-0"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium text-[var(--muted)]">
                    <th className="px-5 py-2.5 text-start">{isAr ? "الشهر" : "Mois"}</th>
                    <th className="px-4 py-2.5 text-start">{isAr ? "المحل" : "Magasin"}</th>
                    <th className="px-5 py-2.5 text-end">{isAr ? "المجموع" : "Total"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {pivot.map((row, index) => (
                    <tr
                      key={`${row.month}-${row.name}-${index}`}
                      className="transition-colors hover:bg-[var(--surface-soft)]"
                    >
                      <td className="tabular-nums-lining px-5 py-2.5 text-xs text-[var(--muted)]">
                        {row.month}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--foreground)]">{row.name}</td>
                      <td className="tabular-nums-lining px-5 py-2.5 text-end font-medium text-[var(--foreground)]">
                        <bdi dir="ltr">{formatCurrency(row.total)}</bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
