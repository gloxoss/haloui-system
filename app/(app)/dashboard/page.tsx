import { DashboardClient } from "@/components/dashboard/dashboard-client";
import type { DashboardData, DashboardDocumentItem } from "@/components/dashboard/types";
import { getActiveCompany } from "@/lib/company";
import { getModuleSlugByType } from "@/lib/constants";
import {
  getDashboardStats,
  getFeatureFlags,
  getRevenueGrid,
  getRevenueStats,
} from "@/lib/data";
import { DOCUMENT_FEATURE_MAP } from "@/lib/features";
import { getServerDictionary, getServerLocale } from "@/lib/i18n/server";
import type { TranslationDictionary } from "@/lib/i18n/types";
import type { DocumentStatus, DocumentType } from "@/lib/types";
import { formatDate, monthKey, todayIso } from "@/lib/utils";

function getDocTypeLabel(type: DocumentType, dict: TranslationDictionary) {
  switch (type) {
    case "devis": return dict.documents.devisTitle;
    case "facture": return dict.documents.factureTitle;
    case "bl": return dict.documents.blTitle;
    case "bs": return dict.documents.bsTitle;
    case "bc": return dict.documents.bcTitle;
    default: return type;
  }
}

function getStatusLabel(status: DocumentStatus, dict: TranslationDictionary) {
  if (status === "imprime") return dict.documents.statusImprime;
  if (status === "valide") return dict.documents.statusValide;
  return dict.documents.statusBrouillon;
}

export default async function DashboardPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const dict = getServerDictionary(locale);

  const company = await getActiveCompany();
  const featureFlags = getFeatureFlags();
  const stats = getDashboardStats(company.id);

  const today = todayIso();
  const currentMonth = monthKey();
  const revenue = featureFlags.chiffre_affaires
    ? getRevenueGrid(currentMonth, company.id)
    : null;
  const revenueStats = featureFlags.chiffre_affaires
    ? getRevenueStats(currentMonth, company.id)
    : null;

  const todayRow = revenue?.table.find((row) => row.date === today);
  const totalDayRevenue = todayRow?.total ?? 0;

  const branches = (revenue?.branches ?? []).map((branch) => {
    const amount = todayRow?.values[branch.id] ?? 0;
    return {
      id: branch.id,
      name: branch.name,
      address: branch.address || "",
      todayAmount: amount,
      closed: amount > 0,
    };
  });

  const rawDocs = stats.latestDocuments as Array<{
    id: number;
    type: DocumentType;
    numero: number;
    date: string;
    total_ttc: number;
    status: DocumentStatus;
    party_name?: string | null;
    branch_name?: string | null;
  }>;

  const recentDocuments: DashboardDocumentItem[] = rawDocs
    .filter((doc) => featureFlags[DOCUMENT_FEATURE_MAP[doc.type]])
    .map((doc) => ({
      id: doc.id,
      type: doc.type,
      typeLabel: getDocTypeLabel(doc.type, dict),
      slug: getModuleSlugByType(doc.type),
      numero: doc.numero,
      date: doc.date,
      dateFormatted: formatDate(doc.date),
      totalTtc: Number(doc.total_ttc ?? 0),
      status: doc.status,
      statusLabel: getStatusLabel(doc.status, dict),
      partyName: String(doc.party_name ?? "—"),
      branchName: String(doc.branch_name ?? "—"),
    }));

  const draftsCount = recentDocuments.filter((doc) => doc.status === "brouillon").length;

  const dailyTrend = (revenueStats?.daily ?? []).map((point) => ({
    date: point.date,
    label: point.date.slice(8, 10),
    total: Number(point.total ?? 0),
  }));

  const formattedDate = new Intl.DateTimeFormat(isAr ? "ar-MA" : "fr-MA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const data: DashboardData = {
    companyId: company.id,
    companyName: isAr && company.arabic_name ? company.arabic_name : company.name,
    todayIso: today,
    todayFormatted: formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1),
    locale,
    features: {
      devis: Boolean(featureFlags.devis),
      factures: Boolean(featureFlags.factures),
      chiffreAffaires: Boolean(featureFlags.chiffre_affaires),
      multiBranches: Boolean(featureFlags.multi_branches),
      personnel: Boolean(featureFlags.personnel),
      clients: Boolean(featureFlags.clients),
      produits: Boolean(featureFlags.produits),
    },
    kpis: {
      todayRevenue: totalDayRevenue,
      monthRevenue: Number(stats.monthTotal ?? 0),
      yearRevenue: Number(stats.yearTotal ?? 0),
      documentsCount: Number(stats.documentsCount ?? 0),
      draftsCount,
      clientsCount: Number(stats.clientsCount ?? 0),
      productsCount: Number(stats.productsCount ?? 0),
      employeesCount: Number(stats.employeesCount ?? 0),
      branchesClosedCount: branches.filter((b) => b.closed).length,
      branchesTotalCount: branches.length,
    },
    dailyTrend,
    branches,
    recentDocuments,
    labels: {
      title: isAr ? "لوحة القيادة" : "Tableau de bord",
      customize: isAr ? "تخصيص" : "Personnaliser",
      resetLayout: isAr ? "إعادة ضبط" : "Réinitialiser",
      densityCompact: isAr ? "مضغوط" : "Compact",
      newDevis: isAr ? "دوڤي جديد" : "Nouveau devis",
      newFacture: isAr ? "فاتورة جديدة" : "Nouvelle facture",
      viewAll: isAr ? "عرض الكل" : "Voir tout",
      enterRevenue: isAr ? "تسجيل المداخيل" : "Saisir la caisse",
      emptyDocsTitle: isAr ? "لا توجد وثائق حالياً" : "Aucun document",
      emptyDocsDesc: isAr
        ? "أنشئ أول دوڤي أو فاتورة لتتبع معاملاتك."
        : "Créez votre premier devis ou facture depuis le bouton en haut.",
      emptyChartTitle: isAr ? "لا توجد مداخيل مسجلة هذا الشهر" : "Aucune recette ce mois-ci",
      emptyChartDesc: isAr
        ? "سيظهر الرسم البياني بمجرد تسجيل أول إغلاق يومي."
        : "La courbe apparaîtra dès la première clôture journalière.",
      widgets: {
        kpis: isAr ? "المؤشرات" : "Indicateurs",
        revenue_chart: isAr ? "المنحنى البياني" : "Évolution CA",
        attention: isAr ? "مهام اليوم" : "À traiter",
        branches: isAr ? "المحلات" : "Magasins",
        recent_docs: isAr ? "آخر الوثائق" : "Documents récents",
      },
    },
  };

  return <DashboardClient data={data} />;
}
