"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { formatCurrency } from "@/lib/utils";
import type { DashboardDailyPoint } from "@/components/dashboard/types";

export function RevenueTrendChart({
  data,
  emptyTitle,
  emptyDesc,
  compact = false,
}: {
  data: DashboardDailyPoint[];
  emptyTitle: string;
  emptyDesc: string;
  compact?: boolean;
}) {
  const hasAnyValue = data.some((point) => point.total > 0);

  if (!hasAnyValue) {
    return (
      <EmptyState
        icon={<TrendingUp size={18} strokeWidth={1.6} />}
        title={emptyTitle}
        description={emptyDesc}
        className={compact ? "py-8" : "py-12"}
      />
    );
  }

  return (
    <div dir="ltr" className={compact ? "h-[210px] w-full" : "h-[260px] w-full"}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="halouiRevGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.18} />
              <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            stroke="var(--border)"
            strokeDasharray="3 3"
            vertical={false}
          />

          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            interval="preserveStartEnd"
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            width={58}
            tickFormatter={(v: number) =>
              v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
            }
          />

          <Tooltip
            cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as DashboardDailyPoint;
              return (
                <div className="haloui-card px-3 py-2 text-xs">
                  <div className="text-[var(--muted)]">{point.date}</div>
                  <div className="tabular-nums-lining mt-0.5 font-semibold text-[var(--foreground)]">
                    {formatCurrency(point.total)}
                  </div>
                </div>
              );
            }}
          />

          <Area
            type="monotone"
            dataKey="total"
            stroke="var(--accent)"
            strokeWidth={2}
            fill="url(#halouiRevGradient)"
            isAnimationActive
            animationDuration={650}
            animationEasing="ease-out"
            dot={{ r: 0 }}
            activeDot={{
              r: 4.5,
              fill: "var(--card)",
              stroke: "var(--accent)",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
