import { CaisseTabsView } from "@/components/caisse/caisse-tabs-view";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { PageHeading } from "@/components/page-heading";
import { RevenueMonthNavigator } from "@/components/revenue/revenue-month-navigator";
import { getActiveCompanyId } from "@/lib/company";
import {
  getCashDaySummary,
  getRevenueGrid,
  getRevenueStats,
  getSystemSalesDocumentsForMonth,
  getSystemSalesForDate,
  listBranches,
  listSortiesCaisse,
} from "@/lib/data";
import { requireFeature } from "@/lib/features";
import { getServerDictionary, getServerLocale } from "@/lib/i18n/server";
import { formatCurrency, monthKey, todayIso } from "@/lib/utils";

export default async function ChiffreAffairesPage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string;
    tab?: string;
    branch?: string;
    date?: string;
  }>;
}) {
  await requireFeature("chiffre_affaires");
  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const dict = getServerDictionary(locale);

  const params = await searchParams;
  const month = params.month || monthKey();
  const date = params.date || todayIso();
  const activeCompanyId = await getActiveCompanyId();
  const branches = listBranches({ activeOnly: true, companyId: activeCompanyId });
  const selectedBranchId = params.branch ? Number(params.branch) : branches[0]?.id || 1;

  const grid = getRevenueGrid(month, activeCompanyId);
  const stats = getRevenueStats(month, activeCompanyId);
  const sorties = listSortiesCaisse({ month, companyId: activeCompanyId });
  const daySummary = getCashDaySummary(date, selectedBranchId);
  const systemSalesToday = getSystemSalesForDate(date, activeCompanyId);
  const systemSaleTotal = systemSalesToday[selectedBranchId] || 0;

  const totalMonthSorties = sorties.reduce((sum, s) => sum + Number(s.montant), 0);
  const netMonthCaisse = stats.monthTotal - totalMonthSorties;
  const salesDocuments = getSystemSalesDocumentsForMonth(month, activeCompanyId);

  return (
    <div className="flex flex-col gap-4">
      <div className="motion-enter">
        <PageHeading title={dict.caisse.title} />
      </div>

      {/* Month Navigator Toolbar with Granular Sales Sync */}
      <div className="motion-enter" style={{ ["--stagger-delay" as string]: "45ms" }}>
        <RevenueMonthNavigator
          currentMonth={month}
          totalSystemMonth={stats.systemMonthTotal}
          salesDocuments={salesDocuments}
          branches={branches}
        />
      </div>

      {/* Dynamic 3-KPI Summary Strip */}
      <div
        className="motion-enter grid grid-cols-1 gap-3.5 sm:grid-cols-3"
        style={{ ["--stagger-delay" as string]: "90ms" }}
      >
        <KpiTile
          variant="featured"
          label={dict.caisse.soldeNet}
          value={formatCurrency(netMonthCaisse)}
          meta={
            netMonthCaisse < 0
              ? isAr ? "عجز شهري" : "Solde déficitaire"
              : isAr ? "الصافي بعد المصاريف" : "Recettes nettes décaissées"
          }
        />
        <KpiTile
          label={dict.caisse.totalRecettes}
          value={formatCurrency(stats.monthTotal)}
          meta={`${branches.length} ${isAr ? "محلات" : branches.length > 1 ? "magasins" : "magasin"}`}
        />
        <KpiTile
          label={dict.caisse.sortiesCaisse}
          value={totalMonthSorties > 0 ? `- ${formatCurrency(totalMonthSorties)}` : formatCurrency(0)}
          meta={`${sorties.length} ${isAr ? "مصروف" : sorties.length > 1 ? "dépenses" : "dépense"}`}
        />
      </div>

      {/* Main Tabbed Workflow */}
      <div className="motion-enter" style={{ ["--stagger-delay" as string]: "135ms" }}>
        <CaisseTabsView
          month={month}
          branches={grid.branches}
          table={grid.table}
          sorties={sorties}
          daySummary={daySummary}
          systemSaleTotal={systemSaleTotal}
          initialTab={params.tab || "cloture"}
          initialBranchId={selectedBranchId}
          initialDate={date}
          chartsDaily={stats.daily}
          chartsMonthlyByBranch={stats.monthlyByBranch}
          pivot={stats.pivot}
          paymentMethods={stats.paymentMethods}
          sortiesTotal={stats.sortiesTotal}
          netCaisse={stats.netCaisse}
          bestDay={stats.bestDay}
          avgDaily={stats.avgDaily}
          bestBranch={stats.bestBranch}
        />
      </div>
    </div>
  );
}
