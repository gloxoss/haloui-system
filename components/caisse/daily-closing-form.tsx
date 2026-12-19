"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Banknote, Building2, Check, ChevronDown, Copy, CreditCard, Receipt } from "lucide-react";

import { saveCashDayClosingAction } from "@/app/actions";
import { StatusPill } from "@/components/app-ui/status-pill";
import { AppDateInput } from "@/components/ui/app-date-input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { UploadField } from "@/components/upload-field";
import { useTranslation } from "@/lib/i18n";
import type { BranchRecord, CashDaySummary } from "@/lib/types";
import { cn, formatCurrency, todayIso } from "@/lib/utils";

export function DailyClosingForm({
  branches,
  initialDate,
  initialBranchId,
  daySummary,
  systemSaleTotal = 0,
}: {
  branches: BranchRecord[];
  initialDate?: string;
  initialBranchId?: number;
  daySummary?: CashDaySummary;
  systemSaleTotal?: number;
}) {
  const { t, locale } = useTranslation();
  const isAr = locale === "ar";
  const router = useRouter();
  const [selectedBranchId, setSelectedBranchId] = React.useState<string>(() => {
    return String(initialBranchId || branches[0]?.id || "");
  });
  const [selectedDate, setSelectedDate] = React.useState<string>(() => initialDate || todayIso());
  const [especes, setEspeces] = React.useState<number>(() => daySummary?.especes ?? 0);
  const [carte, setCarte] = React.useState<number>(() => daySummary?.carte ?? 0);
  const [cheque, setCheque] = React.useState<number>(() => daySummary?.cheque ?? 0);
  const [virement, setVirement] = React.useState<number>(() => daySummary?.virement ?? 0);
  const [notes, setNotes] = React.useState<string>(() => daySummary?.notes ?? "");
  const [preuvePath, setPreuvePath] = React.useState<string>(() => daySummary?.preuve_path ?? "");
  const [showOptional, setShowOptional] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [savedSuccess, setSavedSuccess] = React.useState(false);

  React.useEffect(() => {
    if (daySummary) {
      setEspeces(daySummary.especes || 0);
      setCarte(daySummary.carte || 0);
      setCheque(daySummary.cheque || 0);
      setVirement(daySummary.virement || 0);
      setNotes(daySummary.notes || "");
      setPreuvePath(daySummary.preuve_path || "");
    }
  }, [daySummary]);

  const totalRecettes = Number(especes) + Number(carte) + Number(cheque) + Number(virement);
  const totalSorties = daySummary?.total_sorties || 0;
  const netCaisseEsp = Number(especes) - totalSorties;

  const paymentFields = [
    { key: "especes", label: t.caisse.especes, value: especes, set: setEspeces, icon: Banknote },
    { key: "carte", label: t.caisse.carte, value: carte, set: setCarte, icon: CreditCard },
    { key: "cheque", label: t.caisse.cheque, value: cheque, set: setCheque, icon: Receipt },
    { key: "virement", label: t.caisse.virement, value: virement, set: setVirement, icon: Building2 },
  ];

  return (
    <div className="haloui-card overflow-hidden">
      <form
        action={(formData) => {
          formData.set("branch_id", selectedBranchId);
          formData.set("date", selectedDate);
          formData.set("especes", String(especes));
          formData.set("carte", String(carte));
          formData.set("cheque", String(cheque));
          formData.set("virement", String(virement));
          formData.set("preuve_path", preuvePath);
          formData.set("notes", notes);
          formData.set("statut_cloture", "cloture");

          startTransition(async () => {
            await saveCashDayClosingAction(formData);
            setSavedSuccess(true);
            setTimeout(() => setSavedSuccess(false), 3000);
          });
        }}
      >
        <div className="flex flex-col gap-5 p-5">
          {/* Quick Branch Switcher Strip */}
          {branches.length > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {branches.map((b) => {
                const active = String(b.id) === selectedBranchId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBranchId(String(b.id));
                      router.push(`/chiffre-affaires?tab=cloture&branch=${b.id}&date=${selectedDate}`);
                    }}
                    className={cn(
                      "motion-press h-8 rounded-md border px-2.5 text-xs font-medium",
                      active
                        ? "border-transparent bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]",
                    )}
                  >
                    {b.name}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Store, Date & System Sales */}
          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--muted-strong)]">
                {t.documents.magasin}
              </label>
              <Select
                value={selectedBranchId}
                onValueChange={(val) => {
                  if (val) {
                    setSelectedBranchId(val);
                    router.push(`/chiffre-affaires?tab=cloture&branch=${val}&date=${selectedDate}`);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={isAr ? "اختر المحل" : "Sélectionnez un magasin"} />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <AppDateInput
              label={isAr ? "التاريخ" : "Date"}
              value={selectedDate}
              onChange={(val) => {
                if (val) {
                  setSelectedDate(val);
                  router.push(`/chiffre-affaires?tab=cloture&branch=${selectedBranchId}&date=${val}`);
                }
              }}
              clearable={false}
            />

            <div className="flex h-9 items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[var(--muted)] truncate">{t.caisse.systemSales}</span>
                <span className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                  {formatCurrency(systemSaleTotal)}
                </span>
              </div>
              {systemSaleTotal > 0 ? (
                <button
                  type="button"
                  onClick={() => setEspeces(systemSaleTotal)}
                  className="haloui-action-link shrink-0 px-2 py-1"
                >
                  <Copy size={12} strokeWidth={1.7} />
                  <span>{isAr ? "نسخ" : "Copier"}</span>
                </button>
              ) : null}
            </div>
          </div>

          {savedSuccess ? (
            <div className="motion-enter">
              <StatusPill label={isAr ? "تم الحفظ بنجاح" : "Clôture enregistrée"} tone="success" />
            </div>
          ) : null}

          {/* 4 Clean Payment Inputs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {paymentFields.map(({ key, label, value, set, icon: Icon }) => (
              <div
                key={key}
                className="flex flex-col gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted-strong)]">
                  <Icon size={14} strokeWidth={1.6} className="text-[var(--muted)]" />
                  <span>{label}</span>
                </div>
                <div className="flex h-9 items-center rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--ring)]">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={value === 0 ? "" : value}
                    onChange={(e) => set(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="tabular-nums-lining w-full bg-transparent text-end text-sm font-semibold text-[var(--foreground)] focus:outline-none"
                  />
                  <span className="ms-2 shrink-0 text-[11px] font-medium text-[var(--muted)]">
                    {t.common.mad}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Smooth Collapsible Optional Proof & Notes */}
          <div>
            <button
              type="button"
              onClick={() => setShowOptional(!showOptional)}
              className="motion-press inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted-strong)] hover:text-[var(--foreground)]"
            >
              <ChevronDown
                size={14}
                strokeWidth={1.7}
                className={cn("transition-transform duration-200", showOptional && "rotate-180")}
              />
              <span>
                {isAr ? "ملاحظات أو صورة التوصيل (اختياري)" : "Remarques et justificatif (optionnel)"}
              </span>
            </button>

            <div className="sidebar-accordion" data-open={showOptional ? "true" : "false"}>
              <div className="sidebar-accordion-inner">
                <div className="grid grid-cols-1 gap-4 pt-3 md:grid-cols-2">
                  <div>
                    <UploadField
                      name="preuve_path_file"
                      folder="caisse"
                      initialValue={preuvePath}
                      label={t.caisse.proofTitle}
                    />
                    <input type="hidden" name="preuve_path" value={preuvePath} />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--muted-strong)]">
                      {isAr ? "ملاحظات" : "Remarques"}
                    </label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder={isAr ? "ملاحظات حول إغلاق اليوم..." : "Notes optionnelles..."}
                      className="min-h-[84px] resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Summary & Save Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] bg-[var(--surface-soft)] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-7">
            <div>
              <div className="text-[11px] font-medium text-[var(--muted)]">{t.caisse.totalRecettes}</div>
              <div className="tabular-nums-lining mt-0.5 text-base font-semibold text-[var(--foreground)]">
                {formatCurrency(totalRecettes)}
              </div>
            </div>

            {totalSorties > 0 ? (
              <div>
                <div className="text-[11px] font-medium text-[var(--muted)]">{t.caisse.sortiesCaisse}</div>
                <div className="tabular-nums-lining mt-0.5 text-base font-semibold text-[var(--danger)]">
                  - {formatCurrency(totalSorties)}
                </div>
              </div>
            ) : null}

            <div>
              <div className="text-[11px] font-medium text-[var(--muted)]">{t.caisse.soldeNet}</div>
              <div
                className="tabular-nums-lining mt-0.5 text-base font-semibold"
                style={{ color: netCaisseEsp < 0 ? "var(--danger)" : "var(--accent)" }}
              >
                {formatCurrency(netCaisseEsp)}
              </div>
            </div>
          </div>

          <Button type="submit" variant="primary" disabled={isPending}>
            <Check size={14} strokeWidth={2} />
            <span>{isPending ? (isAr ? "جاري الحفظ..." : "Enregistrement...") : isAr ? "حفظ الإغلاق" : "Enregistrer la clôture"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
