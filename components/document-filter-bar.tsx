"use client";

import * as React from "react";
import Link from "next/link";
import { Select } from "@mantine/core";
import { Filter, RotateCcw } from "lucide-react";

import { AppDateInput } from "@/components/ui/app-date-input";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

interface BranchOption {
  id: number;
  name: string;
}

interface PartyOption {
  id: number;
  name: string;
}

const selectStyles = {
  label: {
    fontSize: "12px",
    fontWeight: 500,
    color: "var(--muted-strong)",
    marginBottom: "4px",
  },
  input: {
    backgroundColor: "var(--card)",
    borderColor: "var(--border)",
    color: "var(--foreground)",
    fontWeight: 400,
    fontSize: "13px",
    height: "36px",
    minHeight: "36px",
    borderRadius: "8px",
  },
} as const;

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

  const branchData = [
    { value: "all", label: isAr ? "جميع المحلات" : "Tous les magasins" },
    ...branches.map((b) => ({ value: String(b.id), label: b.name })),
  ];

  const partyData = [
    {
      value: "all",
      label:
        type === "bc"
          ? isAr ? "جميع الموردين" : "Tous les fournisseurs"
          : isAr ? "جميع الزبناء" : "Tous les clients",
    },
    ...parties.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  const statusData = [
    { value: "all", label: isAr ? "جميع الحالات" : "Tous les états" },
    { value: "brouillon", label: t.documents.statusBrouillon },
    { value: "valide", label: t.documents.statusValide },
    { value: "imprime", label: t.documents.statusImprime },
  ];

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

        <div>
          <input type="hidden" name="branchId" value={branchId} />
          <Select
            label={t.documents.magasin}
            value={branchId}
            onChange={(val) => setBranchId(val || "all")}
            data={branchData}
            searchable
            styles={selectStyles}
          />
        </div>

        <div>
          <input type="hidden" name="partyId" value={partyId} />
          <Select
            label={type === "bc" ? t.documents.fournisseur : t.documents.client}
            value={partyId}
            onChange={(val) => setPartyId(val || "all")}
            data={partyData}
            searchable
            styles={selectStyles}
          />
        </div>

        <div>
          <input type="hidden" name="status" value={status} />
          <Select
            label={t.common.status}
            value={status}
            onChange={(val) => setStatus(val || "all")}
            data={statusData}
            styles={selectStyles}
          />
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" className="flex-1 rounded-md">
            <Filter size={14} strokeWidth={1.7} />
            <span>{t.common.filter}</span>
          </Button>
          {hasActiveFilters ? (
            <Link
              href="?"
              aria-label={isAr ? "إلغاء التصفية" : "Réinitialiser"}
              title={isAr ? "إلغاء التصفية" : "Réinitialiser"}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] transition-colors hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
            >
              <RotateCcw size={14} strokeWidth={1.7} />
            </Link>
          ) : null}
        </div>
      </form>
    </section>
  );
}
