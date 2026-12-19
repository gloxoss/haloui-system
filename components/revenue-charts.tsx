"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, TrendingUp } from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { Panel } from "@/components/app-ui/panel";
import { useTranslation } from "@/lib/i18n";
import { formatCurrency, formatDate } from "@/lib/utils";

const PAYMENT_PALETTE = [
  { key: "especes", fr: "Espèces", ar: "كاش", color: "#2563EB" },
  { key: "carte", fr: "Carte (TPE)", ar: "البطاقة", color: "#0D9488" },
  { key: "cheque", fr: "Chèques", ar: "شيكات", color: "#64748B" },
  { key: "virement", fr: "Virements", ar: "تحويل بنكي", color: "#94A3B8" },
] as const;

export function RevenueCharts({
  daily,
  monthlyByBranch,
  paymentMethods,
  sortiesTotal = 0,
  netCaisse = 0,
  bestDay,
  avgDaily = 0,
  bestBranch,
}: {
  daily: Array<{ date: string; total: number }>;
  monthlyByBranch: Array<{ month: string; name: string; total: number }>;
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
  const { locale } = useTranslation();
  const isAr = locale === "ar";

  const monthRevenueTotal = daily.reduce((sum, d) => sum + Number(d.total), 0);
  const expenseRatio = monthRevenueTotal > 0 ? (sortiesTotal / monthRevenueTotal) * 100 : 0;

  const dailyData = daily.map((d) => ({
    date: d.date,
    label: d.date.slice(8, 10),
    total: Number(d.total ?? 0),
  }));
  const hasDaily = dailyData.some((d) => d.total > 0);

  const paymentPieData = React.useMemo(() => {
    if (!paymentMethods) return [];
    return PAYMENT_PALETTE.map((item) => ({
      name: isAr ? item.ar : item.fr,
      value: Number(paymentMethods[item.key] ?? 0),
      color: item.color,
    })).filter((item) => item.value > 0);
  }, [paymentMethods, isAr]);

  const branchTotals = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const row of monthlyByBranch) {
      map.set(row.name, (map.get(row.name) ?? 0) + Number(row.total ?? 0));
    }
    return Array.from(map.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [monthlyByBranch]);
  const hasBranches = branchTotals.some((b) => b.total > 0);

  return (
    <div className="flex flex-col gap-4">
      {/* Clean 4-KPI Row */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label={isAr ? "المعدل اليومي" : "Moyenne / jour actif"}
          value={formatCurrency(avgDaily)}
        />
        <KpiTile
          label={isAr ? "أفضل يوم" : "Meilleur jour"}
          value={formatCurrency(bestDay?.total ?? 0)}
          meta={bestDay?.date ? formatDate(bestDay.date) : undefined}
        />
        <KpiTile
          label={isAr ? "أفضل محل" : "Meilleur magasin"}
          value={formatCurrency(bestBranch?.total ?? 0)}
          meta={bestBranch?.name || undefined}
        />
        <KpiTile
          label={isAr ? "نسبة المصاريف" : "Ratio dépenses"}
          value={`${expenseRatio.toFixed(1)}%`}
          meta={`${isAr ? "الصافي:" : "Net :"} ${formatCurrency(netCaisse)}`}
        />
      </div>

      {/* Main Trend Area Chart + Payment Donut */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title={isAr ? "تطور المداخيل اليومية" : "Évolution quotidienne"}
          subtitle={isAr ? "المجموع اليومي لكل المحلات" : "Total consolidé du mois"}
        >
          {!hasDaily ? (
            <EmptyState
              icon={<TrendingUp size={18} strokeWidth={1.6} />}
              title={isAr ? "لا توجد مداخيل بعد" : "Aucune recette ce mois-ci"}
              className="py-12"
            />
          ) : (
            <div dir="ltr" className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="caisseAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.16} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#EEF2F6" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#94A3B8", fontSize: 11 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={58}
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as { date: string; total: number };
                      return (
                        <div className="haloui-card rounded-[10px] px-3 py-2 text-xs">
                          <div className="text-[var(--muted)]">{pt.date}</div>
                          <div className="tabular-nums-lining mt-0.5 font-semibold text-[var(--foreground)]">
                            {formatCurrency(pt.total)}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#2563EB"
                    strokeWidth={2.25}
                    fill="url(#caisseAreaGrad)"
                    isAnimationActive
                    animationDuration={650}
                    animationEasing="ease-out"
                    dot={{ r: 3, fill: "#FFFFFF", stroke: "#2563EB", strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: "#0D9488", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          className="lg:col-span-4"
          title={isAr ? "توزيع طرق الأداء" : "Modes de paiement"}
        >
          {paymentPieData.length === 0 ? (
            <EmptyState
              icon={<BarChart3 size={18} strokeWidth={1.6} />}
              title={isAr ? "لا توجد بيانات" : "Aucune répartition"}
              className="py-12"
            />
          ) : (
            <div className="flex flex-col gap-3">
              <div dir="ltr" className="h-[180px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={2}
                      isAnimationActive
                      animationDuration={600}
                    >
                      {paymentPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as { name: string; value: number };
                        return (
                          <div className="haloui-card rounded-[10px] px-3 py-2 text-xs">
                            <div className="text-[var(--muted)]">{item.name}</div>
                            <div className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                              {formatCurrency(item.value)}
                            </div>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-1.5 text-xs">
                {paymentPieData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[var(--muted-strong)]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="tabular-nums-lining font-medium text-[var(--foreground)]">
                      {formatCurrency(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>

      {/* Revenue by Branch Comparison Bar */}
      <Panel title={isAr ? "مقارنة المحلات" : "Comparaison par magasin"}>
        {!hasBranches ? (
          <EmptyState
            icon={<BarChart3 size={18} strokeWidth={1.6} />}
            title={isAr ? "لا توجد مداخيل مسجلة" : "Aucune donnée par magasin"}
            className="py-10"
          />
        ) : (
          <div dir="ltr" className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchTotals} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#EEF2F6" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748B", fontSize: 11 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={58}
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip
                  cursor={{ fill: "rgba(37, 99, 235, 0.06)" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as { name: string; total: number };
                    return (
                      <div className="haloui-card rounded-[10px] px-3 py-2 text-xs">
                        <div className="text-[var(--muted)]">{row.name}</div>
                        <div className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                          {formatCurrency(row.total)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="total"
                  fill="var(--accent)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Panel>
    </div>
  );
}
