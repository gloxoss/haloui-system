import Link from "next/link";
import { ArrowLeftRight, Building2, FileText, Pencil, Plus, Printer } from "lucide-react";

import { EmptyState, KpiTile, Panel, RowActions, StatusPill, type StatusTone } from "@/components/app-ui";
import { DocumentFilterBar } from "@/components/document-filter-bar";
import { PageHeading } from "@/components/page-heading";
import { TD, TH, THead, TR, Table } from "@/components/ui/table";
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
    : type === "facture"
      ? "Nouvelle facture"
      : type === "bl"
        ? "Nouveau bon de livraison"
        : type === "bc"
          ? "Nouveau bon de commande"
          : type === "bs"
            ? "Nouveau bon de sortie"
            : "Nouveau devis";

  return (
    <div className="motion-enter flex flex-col gap-4">
      <PageHeading
        title={getDocTypeName()}
        actions={
          <>
            {type === "bs" ? (
              <Link
                href="/transferts"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-[7px] border border-[var(--border-strong)] bg-[var(--card)] px-3 text-[12.5px] font-medium text-[var(--foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[var(--surface-soft)]"
              >
                <ArrowLeftRight size={14} strokeWidth={1.75} className="text-[var(--muted)]" />
                <span>{isAr ? "تحويلات المخزون" : "Transferts"}</span>
              </Link>
            ) : null}
            <Link
              href={`/${slug}/new`}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-[7px] bg-[var(--accent)] px-3 text-[12.5px] font-medium text-[var(--accent-foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.12)] transition-[filter,transform] duration-150 hover:brightness-[1.1] active:scale-[0.98]"
            >
              <Plus size={14} strokeWidth={2} />
              <span>{newLabel}</span>
            </Link>
          </>
        }
      />

      {/* Dynamic Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiTile
          variant="featured"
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
            icon={<FileText size={16} strokeWidth={1.75} />}
            title={isAr ? "لا توجد وثائق حالياً" : "Aucun document"}
            description={
              isAr
                ? "ابدأ بإنشاء أول وثيقة أو عدّل معايير البحث."
                : "Créez votre premier document ou modifiez les filtres ci-dessus."
            }
            action={
              <Link
                href={`/${slug}/new`}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-[7px] bg-[var(--accent)] px-3 text-[12.5px] font-medium text-[var(--accent-foreground)] transition-[filter,transform] hover:brightness-[1.1] active:scale-[0.98]"
              >
                <Plus size={14} strokeWidth={2} />
                <span>{newLabel}</span>
              </Link>
            }
          />
        ) : (
          <Table minWidth={680}>
            <THead>
              <tr>
                <TH>{dict.documents.number}</TH>
                <TH>{dict.documents.date}</TH>
                <TH>{dict.documents.magasin}</TH>
                <TH>{type === "bc" ? dict.documents.fournisseur : dict.documents.client}</TH>
                <TH className="text-end">{dict.common.total}</TH>
                <TH>{dict.common.status}</TH>
                <TH className="text-end">{dict.common.actions}</TH>
              </tr>
            </THead>
            <tbody>
              {documents.map((document) => (
                <TR key={document.id}>
                  <TD className="whitespace-nowrap">
                    <Link
                      href={`/${slug}/${document.id}/edit`}
                      className="inline-flex items-center gap-2.5 font-medium text-[var(--foreground)] hover:text-[var(--accent-cobalt,#2563eb)]"
                    >
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
                        <FileText size={13.5} strokeWidth={1.75} />
                      </span>
                      <span>#{document.numero}</span>
                    </Link>
                  </TD>
                  <TD className="whitespace-nowrap text-[12px] text-[var(--muted)]">
                    <bdi dir="ltr">{formatDate(document.date)}</bdi>
                  </TD>
                  <TD>
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted-strong)]">
                      <Building2 size={13} strokeWidth={1.6} className="text-[var(--muted)]" />
                      {String(document.branch_name ?? document.source_branch_name ?? "—")}
                    </span>
                  </TD>
                  <TD className="font-medium text-[var(--foreground)]">
                    {String(document.party_name ?? "—")}
                  </TD>
                  <TD className="whitespace-nowrap text-end font-medium text-[var(--foreground)]">
                    <bdi dir="ltr">{formatCurrency(document.total_ttc)}</bdi>
                  </TD>
                  <TD>
                    <StatusPill
                      label={getStatusLabel(document.status)}
                      tone={statusTone(document.status)}
                    />
                  </TD>
                  <TD className="whitespace-nowrap text-end">
                    <RowActions
                      actions={[
                        {
                          label: isAr ? "تعديل" : "Ouvrir",
                          href: `/${slug}/${document.id}/edit`,
                          icon: <Pencil size={13.5} strokeWidth={1.75} />,
                        },
                        {
                          label: isAr ? "طباعة" : "Imprimer",
                          href: `/print/${printKind}/${document.id}`,
                          icon: <Printer size={13.5} strokeWidth={1.75} />,
                        },
                      ]}
                    />
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
