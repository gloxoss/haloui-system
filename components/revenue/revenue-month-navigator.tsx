"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, ChevronLeft, ChevronRight, Download, RefreshCw } from "lucide-react";

import { SyncSalesModal } from "@/components/revenue/sync-sales-modal";
import { useTranslation } from "@/lib/i18n";
import type { BranchRecord, SalesDocumentSyncCandidate } from "@/lib/types";
import { monthKey } from "@/lib/utils";

export function RevenueMonthNavigator({
  currentMonth,
  salesDocuments = [],
  branches = [],
}: {
  currentMonth: string;
  totalSystemMonth?: number;
  salesDocuments?: SalesDocumentSyncCandidate[];
  branches?: BranchRecord[];
}) {
  const { t, locale, isRtl } = useTranslation();
  const isAr = locale === "ar";
  const [syncModalOpen, setSyncModalOpen] = React.useState(false);
  const thisMonth = monthKey();

  const getRelativeMonth = (offset: number) => {
    const [y, m] = currentMonth.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1 + offset, 1));
    const newY = date.getUTCFullYear();
    const newM = String(date.getUTCMonth() + 1).padStart(2, "0");
    return `${newY}-${newM}`;
  };

  const prevMonth = getRelativeMonth(-1);
  const nextMonth = getRelativeMonth(1);

  const formattedMonth = React.useMemo(() => {
    const [y, m] = currentMonth.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, 1));
    return new Intl.DateTimeFormat(isAr ? "ar-MA" : "fr-FR", {
      month: "long",
      year: "numeric",
    }).format(date);
  }, [currentMonth, isAr]);

  const capitalizedMonth = formattedMonth.charAt(0).toUpperCase() + formattedMonth.slice(1);

  return (
    <>
      <div className="haloui-card flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/chiffre-affaires?month=${prevMonth}`}
            title={isAr ? "الشهر السابق" : "Mois précédent"}
            className="motion-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
          >
            {isRtl ? <ChevronRight size={15} strokeWidth={1.7} /> : <ChevronLeft size={15} strokeWidth={1.7} />}
          </Link>

          <div className="flex items-center gap-2 px-1">
            <Calendar size={15} strokeWidth={1.6} className="text-[var(--muted)]" />
            <span className="text-sm font-semibold text-[var(--foreground)]">{capitalizedMonth}</span>
            {currentMonth === thisMonth ? (
              <span className="text-xs text-[var(--muted)]">
                · {isAr ? "الجاري" : "En cours"}
              </span>
            ) : null}
          </div>

          <Link
            href={`/chiffre-affaires?month=${nextMonth}`}
            title={isAr ? "الشهر الموالي" : "Mois suivant"}
            className="motion-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
          >
            {isRtl ? <ChevronLeft size={15} strokeWidth={1.7} /> : <ChevronRight size={15} strokeWidth={1.7} />}
          </Link>

          {currentMonth !== thisMonth ? (
            <Link
              href={`/chiffre-affaires?month=${thisMonth}`}
              className="haloui-action-link"
            >
              {isAr ? "هذا الشهر" : "Ce mois"}
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSyncModalOpen(true)}
            className="motion-press inline-flex h-8.5 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)] hover:bg-[var(--surface-soft)]"
          >
            <RefreshCw size={13} strokeWidth={1.7} className="text-[var(--muted)]" />
            <span>{isAr ? "مزامنة" : "Synchroniser"}</span>
          </button>

          <Link
            href={`/api/chiffre-affaires/export?month=${currentMonth}`}
            className="motion-press inline-flex h-8.5 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)]"
          >
            <Download size={13} strokeWidth={1.7} className="text-[var(--muted)]" />
            <span>{t.common.exportExcel}</span>
          </Link>
        </div>
      </div>

      <SyncSalesModal
        opened={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        month={currentMonth}
        documents={salesDocuments}
        branches={branches}
      />
    </>
  );
}
