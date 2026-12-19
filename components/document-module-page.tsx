import Link from "next/link";
import { ArrowLeftRight, FileText, Pencil, Plus, Printer } from "lucide-react";

import { EmptyState } from "@/components/app-ui/empty-state";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { Panel } from "@/components/app-ui/panel";
import { StatusPill, type StatusTone } from "@/components/app-ui/status-pill";
import { DocumentFilterBar } from "@/components/document-filter-bar";
import { PageHeading } from "@/components/page-heading";
import {
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPE_COMPACT_LABELS,
} from "@/lib/constants";
import { getActiveCompanyId } from "@/lib/company";
import { listBranches, listDocuments, listEntities } from "@/lib/data";
import { requireDocumentFeature } from "@/lib/features";
import { getServerDictionary, getServerLocale } from "@/lib/i18n/server";
import type { DocumentType } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

type DocumentListRow = {
  id: number;
  numero: number;
  date: string;
  total_ttc: number;
  status: keyof typeof DOCUMENT_STATUS_LABELS;
  branch_name?: string | null;
  source_branch_name?: string | null;
  party_name?: string | null;
};

function statusTone(status: keyof typeof DOCUMENT_STATUS_LABELS): StatusTone {
  if (status === "imprime") return "success";
  if (status === "valide") return "info";
  return "warning";
}

export async function DocumentModulePage({
  slug,
  type,
  filters,
}: {
  slug: string;
  type: DocumentType;
  filters: { from?: string; to?: string; branchId?: string; status?: string; partyId?: string };
}) {
  await requireDocumentFeature(type);
  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const dict = getServerDictionary(locale);

  const activeCompanyId = await getActiveCompanyId();
  const branches = listBranches({ activeOnly: true, companyId: activeCompanyId });
  const parties = listEntities(type === "bc" ? "fournisseurs" : "clients");
  const documents = listDocuments(type, {
    companyId: activeCompanyId,
    from: filters.from,
    to: filters.to,
    branchId: filters.branchId ? Number(filters.branchId) : null,
    status: filters.status,
    partyId: filters.partyId ? Number(filters.partyId) : null,
  }) as DocumentListRow[];

  const printKind =
    type === "devis"
      ? "devis"
      : type === "facture"
        ? "facture"
        : type === "bl"
          ? "bon-livraison"
          : type === "bc"
            ? "bon-commande"
            : "bon-sortie";

  const getDocTypeName = () => {
    switch (type) {
      case "devis": return dict.documents.devisTitle;
      case "facture": return dict.documents.factureTitle;
      case "bl": return dict.documents.blTitle;
      case "bs": return dict.documents.bsTitle;
      case "bc": return dict.documents.bcTitle;
      default: return DOCUMENT_TYPE_COMPACT_LABELS[type];
    }
  };

  const getStatusLabel = (st: keyof typeof DOCUMENT_STATUS_LABELS) => {
    switch (st) {
      case "brouillon": return dict.documents.statusBrouillon;
      case "valide": return dict.documents.statusValide;
      case "imprime": return dict.documents.statusImprime;
      default: return DOCUMENT_STATUS_LABELS[st];
    }
  };

  const totalAmount = documents.reduce((sum, doc) => sum + Number(doc.total_ttc ?? 0), 0);
  const draftsCount = documents.filter((doc) => doc.status === "brouillon").length;
  const validatedCount = documents.filter((doc) => doc.status !== "brouillon").length;
  const newLabel = isAr
    ? `إضافة ${getDocTypeName()}`
    : `Nouveau ${DOCUMENT_TYPE_COMPACT_LABELS[type].toLowerCase()}`;

  return (
    <div className="motion-enter flex flex-col gap-4">
      <PageHeading
        title={getDocTypeName()}
        actions={
          <>
            {type === "bs" ? (
              <Link
                href="/transferts"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-soft)]"
              >
                <ArrowLeftRight size={14} strokeWidth={1.6} className="text-[var(--muted)]" />
                <span>{isAr ? "تحويلات المخزون" : "Transferts"}</span>
              </Link>
            ) : null}
            <Link
              href={`/${slug}/new`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.12)] transition-[filter,transform] duration-150 hover:brightness-[1.06] active:scale-[0.98]"
            >
              <Plus size={14} strokeWidth={2} />
              <span>{newLabel}</span>
            </Link>
          </>
        }
      />

      {/* Dynamic Summary Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiTile
          label={isAr ? "المجموع" : "Montant total"}
          value={formatCurrency(totalAmount)}
          meta={`${documents.length} ${isAr ? "وثيقة" : documents.length > 1 ? "documents" : "document"}`}
        />
        <KpiTile
          label={isAr ? "مؤكدة / مطبوعة" : "Validés & imprimés"}
          value={String(validatedCount)}
        />
        <KpiTile
          label={isAr ? "مسودات" : "Brouillons"}
          value={String(draftsCount)}
        />
      </div>

      <DocumentFilterBar
        type={type}
        branches={branches}
        parties={parties}
        filters={filters}
      />

      <Panel
        title={getDocTypeName()}
        subtitle={
          documents.length > 0
            ? `${documents.length} ${isAr ? "نتيجة" : documents.length > 1 ? "résultats" : "résultat"}`
            : undefined
        }
        contentClassName={documents.length === 0 ? undefined : "p-0"}
      >
        {documents.length === 0 ? (
          <EmptyState
            icon={<FileText size={18} strokeWidth={1.6} />}
            title={isAr ? "لا توجد وثائق حالياً" : "Aucun document"}
            description={
              isAr
                ? "ابدأ بإنشاء أول وثيقة أو عدّل معايير البحث."
                : "Créez votre premier document ou modifiez les filtres ci-dessus."
            }
            action={
              <Link
                href={`/${slug}/new`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent-foreground)] transition-[filter,transform] hover:brightness-[1.06] active:scale-[0.98]"
              >
                <Plus size={14} strokeWidth={2} />
                <span>{newLabel}</span>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium text-[var(--muted)]">
                  <th className="px-5 py-2.5 text-start">{dict.documents.number}</th>
                  <th className="px-4 py-2.5 text-start">{dict.documents.date}</th>
                  <th className="px-4 py-2.5 text-start">{dict.documents.magasin}</th>
                  <th className="px-4 py-2.5 text-start">
                    {type === "bc" ? dict.documents.fournisseur : dict.documents.client}
                  </th>
                  <th className="px-4 py-2.5 text-end">{dict.common.total}</th>
                  <th className="px-4 py-2.5 text-start">{dict.common.status}</th>
                  <th className="px-5 py-2.5 text-end">{dict.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {documents.map((document) => (
                  <tr
                    key={document.id}
                    className="transition-colors hover:bg-[var(--surface-soft)]"
                  >
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link
                        href={`/${slug}/${document.id}/edit`}
                        className="tabular-nums-lining font-medium text-[var(--accent)] hover:underline"
                      >
                        #{document.numero}
                      </Link>
                    </td>
                    <td className="tabular-nums-lining whitespace-nowrap px-4 py-3 text-xs text-[var(--muted)]">
                      <bdi dir="ltr">{formatDate(document.date)}</bdi>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--muted-strong)]">
                      {String(document.branch_name ?? document.source_branch_name ?? "—")}
                    </td>
                    <td className="px-4 py-3 text-[var(--foreground)]">
                      {String(document.party_name ?? "—")}
                    </td>
                    <td className="tabular-nums-lining whitespace-nowrap px-4 py-3 text-end font-medium text-[var(--foreground)]">
                      <bdi dir="ltr">{formatCurrency(document.total_ttc)}</bdi>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill
                        label={getStatusLabel(document.status)}
                        tone={statusTone(document.status)}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-end">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/${slug}/${document.id}/edit`}
                          title={isAr ? "تعديل" : "Ouvrir"}
                          aria-label={isAr ? "تعديل" : "Ouvrir"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted-strong)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                        >
                          <Pencil size={14} strokeWidth={1.6} />
                        </Link>
                        <Link
                          href={`/print/${printKind}/${document.id}`}
                          target="_blank"
                          title={isAr ? "طباعة" : "Imprimer"}
                          aria-label={isAr ? "طباعة" : "Imprimer"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted-strong)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                        >
                          <Printer size={14} strokeWidth={1.6} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
