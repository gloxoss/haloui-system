"use client";

import * as React from "react";
import { syncSelectedSalesAction } from "@/app/actions";
import { EmptyState } from "@/components/app-ui/empty-state";
import { StatusPill } from "@/components/app-ui/status-pill";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";
import { type BranchRecord, type SalesDocumentSyncCandidate } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Checkbox, Modal } from "@mantine/core";
import { Check, CheckSquare, FileText, RefreshCw, Square } from "lucide-react";

export function SyncSalesModal({
  opened,
  onClose,
  month,
  documents,
  branches,
}: {
  opened: boolean;
  onClose: () => void;
  month: string;
  documents: SalesDocumentSyncCandidate[];
  branches: BranchRecord[];
}) {
  const { locale } = useTranslation();
  const isRtl = locale === "ar";
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(
    () => new Set(documents.map((d) => d.id))
  );
  const [branchFilter, setBranchFilter] = React.useState<string>("all");
  const [isPending, startTransition] = React.useTransition();
  const [success, setSuccess] = React.useState(false);

  React.useEffect(() => {
    setSelectedIds(new Set(documents.map((d) => d.id)));
  }, [documents]);

  const filteredDocs = React.useMemo(() => {
    if (branchFilter === "all") return documents;
    return documents.filter((d) => String(d.branch_id) === branchFilter);
  }, [documents, branchFilter]);

  const toggleSelectAll = (select: boolean) => {
    if (select) {
      const allIds = new Set(selectedIds);
      filteredDocs.forEach((d) => allIds.add(d.id));
      setSelectedIds(allIds);
    } else {
      const remaining = new Set(selectedIds);
      filteredDocs.forEach((d) => remaining.delete(d.id));
      setSelectedIds(remaining);
    }
  };

  const toggleOne = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const selectedTotal = React.useMemo(() => {
    return documents
      .filter((d) => selectedIds.has(d.id))
      .reduce((sum, d) => sum + Number(d.total_ttc), 0);
  }, [documents, selectedIds]);

  const selectedCount = documents.filter((d) => selectedIds.has(d.id)).length;

  const handleConfirm = () => {
    if (selectedIds.size === 0) return;
    startTransition(async () => {
      await syncSelectedSalesAction(Array.from(selectedIds), month);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1200);
    });
  };

  const alignNum = isRtl ? "text-left" : "text-right";

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--accent)]">
            <RefreshCw className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
              {isRtl ? "مزامنة المبيعات في الصندوق" : "Synchroniser les ventes"}
            </span>
            <p className="text-xs font-normal text-[var(--muted)]">
              {isRtl
                ? "اختر الفواتير وبونات التوصيل المراد إدراجها في حساب المداخيل"
                : "Sélectionnez les factures et bons de livraison à intégrer au journal"}
            </p>
          </div>
        </div>
      }
      size="xl"
      radius="lg"
      padding="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 2 }}
      styles={{
        content: {
          backgroundColor: "var(--card)",
        },
        header: {
          backgroundColor: "var(--card)",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "14px",
        },
        body: {
          backgroundColor: "var(--card)",
        },
      }}
    >
      <div className="mt-3 grid gap-3.5">
        {/* Filters & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={() => toggleSelectAll(true)}
              disabled={filteredDocs.length === 0}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {isRtl ? "تحديد الكل" : "Tout sélectionner"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={() => toggleSelectAll(false)}
              disabled={filteredDocs.length === 0}
            >
              <Square className="h-3.5 w-3.5" />
              {isRtl ? "إلغاء التحديد" : "Tout désélectionner"}
            </Button>
          </div>

          <Select value={branchFilter} onValueChange={setBranchFilter}>
            <SelectTrigger className="w-full sm:w-[210px]">
              <SelectValue
                placeholder={isRtl ? "تصفية حسب المحل" : "Filtrer par magasin"}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                {isRtl ? "جميع المحلات" : "Tous les magasins"}
              </SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Documents Table */}
        {filteredDocs.length === 0 ? (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)]/50 p-6">
            <EmptyState
              icon={<FileText className="h-4 w-4" />}
              title={
                isRtl
                  ? "لا توجد فواتير أو بونات توصيل لهذا الشهر"
                  : "Aucun document éligible pour ce mois"
              }
              description={
                isRtl
                  ? "تأكد من إنشاء فواتير أو بونات وتعيين المحل التابع لها."
                  : "Vérifiez que les pièces commerciales sont rattachées à un magasin."
              }
            />
          </div>
        ) : (
          <div className="max-h-[360px] overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--card)]">
            <table className="w-full border-collapse text-[12.5px]">
              <thead className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                <tr>
                  <th className="w-[44px] px-3 py-2.5 text-center">
                    <Checkbox
                      checked={
                        filteredDocs.length > 0 &&
                        filteredDocs.every((d) => selectedIds.has(d.id))
                      }
                      indeterminate={
                        filteredDocs.some((d) => selectedIds.has(d.id)) &&
                        !filteredDocs.every((d) => selectedIds.has(d.id))
                      }
                      onChange={(e) => toggleSelectAll(e.currentTarget.checked)}
                      size="xs"
                    />
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {isRtl ? "الوثيقة" : "Document"}
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {isRtl ? "التاريخ" : "Date"}
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {isRtl ? "المحل" : "Magasin"}
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {isRtl ? "الزبون" : "Client"}
                  </th>
                  <th className={cn("px-3.5 py-2.5", alignNum)}>
                    {isRtl ? "المبلغ TTC" : "Montant TTC"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]/70">
                {filteredDocs.map((doc) => {
                  const isChecked = selectedIds.has(doc.id);
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => toggleOne(doc.id)}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-[var(--surface-soft)]/80",
                        isChecked && "bg-[var(--accent)]/[0.04]"
                      )}
                    >
                      <td
                        className="px-3 py-2 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={isChecked}
                          onChange={() => toggleOne(doc.id)}
                          size="xs"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <StatusPill
                            tone={doc.type === "facture" ? "info" : "success"}
                            label={doc.type === "facture" ? "FAC" : "BL"}
                          />
                          <span className="tabular-nums-lining font-medium text-[var(--foreground)]">
                            #{doc.numero}
                          </span>
                        </div>
                      </td>
                      <td className="tabular-nums-lining whitespace-nowrap px-3 py-2 text-[var(--muted)]">
                        {formatDate(doc.date)}
                      </td>
                      <td className="px-3 py-2 font-medium text-[var(--foreground)]">
                        {doc.branch_name}
                      </td>
                      <td className="max-w-[160px] truncate px-3 py-2 text-[var(--muted)]">
                        {doc.party_name}
                      </td>
                      <td
                        className={cn(
                          "tabular-nums-lining whitespace-nowrap px-3.5 py-2 font-semibold text-[var(--foreground)]",
                          alignNum
                        )}
                      >
                        {formatCurrency(doc.total_ttc)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Live Summary Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3">
          <div>
            <p className="text-[11px] font-medium text-[var(--muted)]">
              {isRtl ? "المجموع المحدد للتسجيل" : "Total sélectionné à synchroniser"}
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="tabular-nums-lining text-[18px] font-semibold tracking-tight text-[var(--accent)]">
                {formatCurrency(selectedTotal)}
              </span>
              <span className="text-xs text-[var(--muted)]">
                ({selectedCount}{" "}
                {isRtl ? "وثائق" : selectedCount > 1 ? "documents" : "document"})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {isRtl ? "إلغاء" : "Annuler"}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={selectedCount === 0 || isPending}
              onClick={handleConfirm}
            >
              {success ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <RefreshCw className={cn("h-3.5 w-3.5", isPending && "animate-spin")} />
              )}
              {success
                ? isRtl
                  ? "تمت المزامنة"
                  : "Synchronisé"
                : isRtl
                ? "تأكيد المزامنة"
                : "Confirmer la synchronisation"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
