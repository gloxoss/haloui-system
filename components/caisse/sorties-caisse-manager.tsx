"use client";

import * as React from "react";
import Image from "next/image";
import { deleteSortieCaisseAction, saveSortieCaisseAction } from "@/app/actions";
import { AnimatedValue } from "@/components/app-ui/animated-value";
import { EmptyState } from "@/components/app-ui/empty-state";
import { StatusPill } from "@/components/app-ui/status-pill";
import { AppDateInput } from "@/components/ui/app-date-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { UploadField } from "@/components/upload-field";
import { useTranslation } from "@/lib/i18n";
import { type BranchRecord, type SortieCaisseRecord } from "@/lib/types";
import { cn, formatCurrency, formatDate, todayIso } from "@/lib/utils";
import { Modal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";

const PRESET_MOTIFS_FR = [
  "Achat fournitures de bureau",
  "Frais de transport / livraison",
  "Avance sur salaire",
  "Entretien & Réparation",
  "Paiement fournisseur comptant",
  "Produits de nettoyage",
  "Frais de carburant",
  "Autre dépense diverse",
];

const PRESET_MOTIFS_AR = [
  "تسبيق على الصالير (Avance)",
  "سلعة وفورنيسور كاش",
  "مصاريف النقل والتوصيل",
  "إصلاح وصيانة",
  "لوازم التنظيف والمكتب",
  "مصاريف محروقات ومازوط",
  "مصاريف أخرى متنوعة",
];

export function SortiesCaisseManager({
  branches,
  sorties,
  currentMonth,
}: {
  branches: BranchRecord[];
  sorties: SortieCaisseRecord[];
  currentMonth: string;
}) {
  const { t, locale } = useTranslation();
  const isRtl = locale === "ar";
  const [opened, { open, close }] = useDisclosure(false);
  const [previewImage, setPreviewImage] = React.useState<string | null>(null);
  const [selectedBranchFilter, setSelectedBranchFilter] = React.useState<string>("all");
  const [formBranchId, setFormBranchId] = React.useState<string>(
    branches[0] ? String(branches[0].id) : ""
  );
  const motifOptions = isRtl ? PRESET_MOTIFS_AR : PRESET_MOTIFS_FR;
  const [formMotif, setFormMotif] = React.useState<string>(motifOptions[0]);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setFormMotif(isRtl ? PRESET_MOTIFS_AR[0] : PRESET_MOTIFS_FR[0]);
  }, [isRtl]);

  const filteredSorties = React.useMemo(() => {
    if (selectedBranchFilter === "all") return sorties;
    return sorties.filter((s) => String(s.branch_id) === selectedBranchFilter);
  }, [sorties, selectedBranchFilter]);

  const totalSorties = React.useMemo(() => {
    return filteredSorties.reduce((sum, s) => sum + Number(s.montant), 0);
  }, [filteredSorties]);

  const alignNum = isRtl ? "text-left" : "text-right";

  return (
    <div className="grid gap-4">
      {/* Header Toolbar & Summary Strip */}
      <section className="haloui-card motion-enter p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                {isRtl ? "مصاريف وخرجات الصندوق" : "Sorties de caisse & dépenses"}
              </h3>
              <StatusPill
                tone={filteredSorties.length > 0 ? "danger" : "neutral"}
                label={`${filteredSorties.length} ${isRtl ? "مصاريف" : filteredSorties.length > 1 ? "sorties" : "sortie"}`}
              />
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {isRtl
                ? "سجل مصاريف لاكيس اليومية مع الصور والتوصيلات وأسباب الخروج."
                : "Registre des dépenses de caisse quotidiennes avec reçus et motifs."}
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Select value={selectedBranchFilter} onValueChange={setSelectedBranchFilter}>
              <SelectTrigger className="w-full sm:w-[190px]">
                <SelectValue
                  placeholder={isRtl ? "جميع المحلات" : "Tous les magasins"}
                >
                  {selectedBranchFilter === "all"
                    ? (isRtl ? "جميع المحلات" : "Tous les magasins")
                    : (branches.find((b) => String(b.id) === selectedBranchFilter)?.name ?? "")}
                </SelectValue>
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

            <Button
              type="button"
              variant="primary"
              onClick={open}
              className="w-full whitespace-nowrap sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              {isRtl ? "تسجيل مصروف" : "Nouvelle sortie"}
            </Button>
          </div>
        </div>

        {/* Recessed Total Bar */}
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-[var(--border)]/80 bg-[var(--surface-soft)] px-3.5 py-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
            {isRtl
              ? `مجموع المصاريف (${currentMonth})`
              : `Total des sorties (${currentMonth})`}
          </span>
          <span className="tabular-nums-lining text-[18px] font-semibold tracking-tight text-rose-600">
            <AnimatedValue value={formatCurrency(totalSorties)} />
          </span>
        </div>
      </section>

      {/* Ledger Table */}
      <section className="haloui-card motion-enter min-w-0 overflow-hidden p-0">
        {filteredSorties.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Receipt className="h-4 w-4" />}
              title={
                isRtl
                  ? "ما كاين حتى خروج أموال مسجل"
                  : "Aucune sortie enregistrée"
              }
              description={
                isRtl
                  ? "أضف أول مصروف لهاد الشهر لتتبع المصاريف والتوصيلات."
                  : "Enregistrez la première dépense du mois pour suivre vos justificatifs."
              }
              action={
                <Button type="button" variant="secondary" onClick={open}>
                  <Plus className="h-3.5 w-3.5" />
                  {isRtl ? "تسجيل مصروف" : "Ajouter une sortie"}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                  <th className={cn("px-4 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {t.documents.date}
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {t.documents.magasin}
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {isRtl ? "سبب الخروج" : "Motif"}
                  </th>
                  <th className={cn("px-3 py-2.5", isRtl ? "text-right" : "text-left")}>
                    {isRtl ? "المستفيد" : "Bénéficiaire"}
                  </th>
                  <th className={cn("px-3 py-2.5", alignNum)}>{t.common.total}</th>
                  <th className="px-3 py-2.5 text-center">
                    {isRtl ? "التوصيل" : "Justificatif"}
                  </th>
                  <th className="w-[72px] px-3 py-2.5 text-center">
                    {t.common.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]/70">
                {filteredSorties.map((s) => (
                  <tr
                    key={s.id}
                    className="transition-colors hover:bg-[var(--surface-soft)]/70"
                  >
                    <td className="tabular-nums-lining whitespace-nowrap px-4 py-2.5 font-medium text-[var(--foreground)]">
                      {formatDate(s.date)}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusPill
                        tone="info"
                        label={s.branch_name || `Magasin #${s.branch_id}`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-[var(--foreground)]">
                        {s.motif}
                      </div>
                      {s.notes ? (
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {s.notes}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--muted)]">
                      {s.beneficiaire || "—"}
                    </td>
                    <td
                      className={cn(
                        "tabular-nums-lining whitespace-nowrap px-3 py-2.5 font-semibold text-rose-600",
                        alignNum
                      )}
                    >
                      -{formatCurrency(s.montant)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {s.preuve_path ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImage(s.preuve_path)}
                          title={isRtl ? "عرض التوصيل" : "Voir le justificatif"}
                          className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/[0.06] hover:text-[var(--accent)]"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--muted)]/70">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <form
                        action={(formData) => {
                          if (
                            window.confirm(
                              isRtl
                                ? "تأكيد حذف هذا المصروف؟"
                                : "Confirmer la suppression de cette sortie de caisse ?"
                            )
                          ) {
                            startTransition(async () => {
                              await deleteSortieCaisseAction(formData);
                            });
                          }
                        }}
                      >
                        <input type="hidden" name="id" value={s.id} />
                        <button
                          type="submit"
                          disabled={isPending}
                          title={isRtl ? "حذف" : "Supprimer"}
                          aria-label={isRtl ? "حذف" : "Supprimer"}
                          className="motion-press inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal: New Sortie de Caisse */}
      <Modal
        opened={opened}
        onClose={close}
        title={
          <span className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
            {isRtl ? "تسجيل خروج أموال من الصندوق" : "Enregistrer une sortie de caisse"}
          </span>
        }
        size="lg"
        radius="lg"
        overlayProps={{ backgroundOpacity: 0.45, blur: 2 }}
        styles={{
          content: { backgroundColor: "var(--card)" },
          header: { backgroundColor: "var(--card)" },
          body: { backgroundColor: "var(--card)" },
        }}
      >
        <form
          className="grid gap-3.5"
          action={(formData) => {
            startTransition(async () => {
              await saveSortieCaisseAction(formData);
              close();
            });
          }}
        >
          <input type="hidden" name="branch_id" value={formBranchId} />
          <input type="hidden" name="motif" value={formMotif} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-[var(--foreground)]">
                {t.documents.magasin}
              </label>
              <Select value={formBranchId} onValueChange={setFormBranchId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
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

            <div className="grid gap-1.5">
              <AppDateInput
                label={isRtl ? "تاريخ المصروف" : "Date de la dépense"}
                name="date"
                defaultValue={todayIso()}
                clearable={false}
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor="sortie-montant"
              className="text-xs font-medium text-[var(--foreground)]"
            >
              {isRtl ? "المبلغ المخرج (درهم)" : "Montant de la sortie (MAD)"}
            </label>
            <Input
              id="sortie-montant"
              type="number"
              step="0.01"
              min="0.1"
              name="montant"
              required
              placeholder="0.00"
              className="tabular-nums-lining h-10 text-[15px] font-semibold text-rose-600"
            />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-[var(--foreground)]">
              {isRtl ? "سبب المصروف الرئيسي" : "Motif principal"}
            </label>
            <Select value={formMotif} onValueChange={setFormMotif}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {motifOptions.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor="sortie-beneficiaire"
              className="text-xs font-medium text-[var(--foreground)]"
            >
              {isRtl ? "المستفيد (اختياري)" : "Bénéficiaire (optionnel)"}
            </label>
            <Input
              id="sortie-beneficiaire"
              type="text"
              name="beneficiaire"
              placeholder={
                isRtl
                  ? "مثال: سمية الليفرور، صباغ، مستخدم..."
                  : "Ex : Nom du livreur, électricien, employé..."
              }
            />
          </div>

          <UploadField
            name="preuve_path"
            folder="caisse"
            label={
              isRtl
                ? "صورة التوصيل أو وصل الأداء أو الفاتورة"
                : "Photo du justificatif / ticket de caisse"
            }
          />

          <div className="grid gap-1.5">
            <label
              htmlFor="sortie-notes"
              className="text-xs font-medium text-[var(--foreground)]"
            >
              {isRtl ? "ملاحظات إضافية" : "Notes complémentaires"}
            </label>
            <Textarea
              id="sortie-notes"
              name="notes"
              rows={2}
              placeholder={
                isRtl
                  ? "تفاصيل إضافية حول المصروف..."
                  : "Détails sur l'achat ou le motif..."
              }
            />
          </div>

          <div className="mt-1 flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            <Button type="button" variant="secondary" onClick={close}>
              {t.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              <Plus className="h-3.5 w-3.5" />
              {isRtl ? "تسجيل المصروف" : "Enregistrer la sortie"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Receipt Preview */}
      <Modal
        opened={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={
          <span className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
            {isRtl ? "التوصيل المرفق" : "Justificatif de dépense"}
          </span>
        }
        size="md"
        radius="lg"
      >
        {previewImage ? (
          <div className="flex flex-col items-center gap-3 p-1">
            <div className="relative h-[340px] w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-soft)]">
              <Image
                src={previewImage}
                alt={isRtl ? "التوصيل" : "Justificatif"}
                fill
                className="object-contain"
              />
            </div>
            <a
              href={previewImage}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {isRtl ? "فتح في نافذة جديدة" : "Ouvrir dans un nouvel onglet"}
            </a>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
