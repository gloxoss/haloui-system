"use client";

import * as React from "react";
import Link from "next/link";
import { Filter, RotateCcw } from "lucide-react";

import { AppDateInput } from "@/components/ui/app-date-input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";

interface BranchOption {
  id: number;
  name: string;
}

interface PartyOption {
  id: number;
  name: string;
}

export function DocumentFilterBar({
  type,
  branches,
  parties,
  filters,
}: {
  type: "devis" | "facture" | "bl" | "bs" | "bc";
  branches: BranchOption[];
  parties: PartyOption[];
  filters: {
    from?: string;
    to?: string;
    branchId?: string;
    partyId?: string;
    status?: string;
  };
}) {
  const { t, locale } = useTranslation();
  const isAr = locale === "ar";
  const [fromDate, setFromDate] = React.useState(filters.from || "");
  const [toDate, setToDate] = React.useState(filters.to || "");
  const [branchId, setBranchId] = React.useState(filters.branchId || "all");
  const [partyId, setPartyId] = React.useState(filters.partyId || "all");
  const [status, setStatus] = React.useState(filters.status || "all");

  const allBranchesLabel = isAr ? "جميع المحلات" : "Tous les magasins";
  const allPartiesLabel =
    type === "bc"
      ? isAr ? "جميع الموردين" : "Tous les fournisseurs"
      : isAr ? "جميع الزبناء" : "Tous les clients";
  const allStatusLabel = isAr ? "جميع الحالات" : "Tous les états";

  const selectedBranchLabel =
    branchId === "all"
      ? allBranchesLabel
      : (branches.find((b) => String(b.id) === branchId)?.name ?? allBranchesLabel);
  const selectedPartyLabel =
    partyId === "all"
      ? allPartiesLabel
      : (parties.find((p) => String(p.id) === partyId)?.name ?? allPartiesLabel);
  const selectedStatusLabel =
    status === "brouillon"
      ? t.documents.statusBrouillon
      : status === "valide"
        ? t.documents.statusValide
        : status === "imprime"
          ? t.documents.statusImprime
          : allStatusLabel;

  const hasActiveFilters = Boolean(
    fromDate ||
      toDate ||
      (branchId && branchId !== "all") ||
      (partyId && partyId !== "all") ||
      (status && status !== "all"),
  );

  return (
    <section className="haloui-card p-3.5">
      <form
        method="GET"
        action=""
        className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-6"
      >
        <AppDateInput
          name="from"
          label={t.common.from}
          value={fromDate}
          onChange={setFromDate}
          placeholder={isAr ? "تاريخ البداية" : "Début"}
        />

        <AppDateInput
          name="to"
          label={t.common.to}
          value={toDate}
          onChange={setToDate}
          placeholder={isAr ? "تاريخ النهاية" : "Fin"}
        />

        <div className="grid gap-1">
          <input type="hidden" name="branchId" value={branchId} />
          <span className="text-[11.5px] font-medium text-[var(--muted-strong)]">
            {t.documents.magasin}
          </span>
          <Select value={branchId} onValueChange={setBranchId}>
            <SelectTrigger className="h-8.5 rounded-[7px] border-[var(--border-strong)]">
              <SelectValue placeholder={allBranchesLabel}>{selectedBranchLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allBranchesLabel}</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1">
          <input type="hidden" name="partyId" value={partyId} />
          <span className="text-[11.5px] font-medium text-[var(--muted-strong)]">
            {type === "bc" ? t.documents.fournisseur : t.documents.client}
          </span>
          <Select value={partyId} onValueChange={setPartyId}>
            <SelectTrigger className="h-8.5 rounded-[7px] border-[var(--border-strong)]">
              <SelectValue placeholder={allPartiesLabel}>{selectedPartyLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allPartiesLabel}</SelectItem>
              {parties.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1">
          <input type="hidden" name="status" value={status} />
          <span className="text-[11.5px] font-medium text-[var(--muted-strong)]">
            {t.common.status}
          </span>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-8.5 rounded-[7px] border-[var(--border-strong)]">
              <SelectValue placeholder={allStatusLabel}>{selectedStatusLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{allStatusLabel}</SelectItem>
              <SelectItem value="brouillon">{t.documents.statusBrouillon}</SelectItem>
              <SelectItem value="valide">{t.documents.statusValide}</SelectItem>
              <SelectItem value="imprime">{t.documents.statusImprime}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" className="flex-1">
            <Filter size={13.5} strokeWidth={1.75} />
            <span>{t.common.filter}</span>
          </Button>
          {hasActiveFilters ? (
            <Link
              href="?"
              aria-label={isAr ? "إلغاء التصفية" : "Réinitialiser"}
              title={isAr ? "إلغاء التصفية" : "Réinitialiser"}
              className="inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-[7px] border border-[var(--border-strong)] bg-[var(--card)] text-[var(--muted-strong)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
            >
              <RotateCcw size={13.5} strokeWidth={1.75} />
            </Link>
          ) : null}
        </div>
      </form>
    </section>
  );
}
