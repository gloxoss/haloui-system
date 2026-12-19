import type { DocumentStatus, DocumentType } from "@/lib/types";

export type DashboardWidgetId =
  | "kpis"
  | "revenue_chart"
  | "attention"
  | "branches"
  | "recent_docs";

export type DashboardLayoutConfig = {
  order: DashboardWidgetId[];
  hidden: DashboardWidgetId[];
  compact: boolean;
};

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayoutConfig = {
  order: ["kpis", "revenue_chart", "attention", "branches", "recent_docs"],
  hidden: [],
  compact: false,
};

export type DashboardDocumentItem = {
  id: number;
  type: DocumentType;
  typeLabel: string;
  slug: string;
  numero: number;
  date: string;
  dateFormatted: string;
  totalTtc: number;
  status: DocumentStatus;
  statusLabel: string;
  partyName: string;
  branchName: string;
};

export type DashboardBranchItem = {
  id: number;
  name: string;
  address: string;
  todayAmount: number;
  closed: boolean;
};

export type DashboardDailyPoint = {
  date: string;
  label: string;
  total: number;
};

export type DashboardData = {
  companyId: number;
  companyName: string;
  todayIso: string;
  todayFormatted: string;
  locale: "fr" | "ar";
  features: {
    devis: boolean;
    factures: boolean;
    chiffreAffaires: boolean;
    multiBranches: boolean;
    personnel: boolean;
    clients: boolean;
    produits: boolean;
  };
  kpis: {
    todayRevenue: number;
    monthRevenue: number;
    yearRevenue: number;
    documentsCount: number;
    draftsCount: number;
    clientsCount: number;
    productsCount: number;
    employeesCount: number;
    branchesClosedCount: number;
    branchesTotalCount: number;
  };
  dailyTrend: DashboardDailyPoint[];
  branches: DashboardBranchItem[];
  recentDocuments: DashboardDocumentItem[];
  labels: {
    title: string;
    customize: string;
    resetLayout: string;
    densityCompact: string;
    newDevis: string;
    newFacture: string;
    viewAll: string;
    enterRevenue: string;
    emptyDocsTitle: string;
    emptyDocsDesc: string;
    emptyChartTitle: string;
    emptyChartDesc: string;
    widgets: Record<DashboardWidgetId, string>;
  };
};
