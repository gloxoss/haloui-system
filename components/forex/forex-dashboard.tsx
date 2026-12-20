"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  Badge,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  TextInput,
  NumberInput,
  Tooltip,
  Alert,
  Switch,
  ActionIcon,
  Title,
} from "@mantine/core";
import {
  Coins,
  RefreshCw,
  Plus,
  Calculator,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Scale,
  Globe,
  Search,
  ArrowRightLeft,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  CircleDollarSign,
  Copy,
  Check,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { PageHeading } from "@/components/page-heading";
import { useTranslation } from "@/lib/i18n";
import {
  syncExchangeRatesAction,
  deleteForexTransactionAction,
  saveExchangeRateAction,
} from "@/app/actions";
import { RateModal } from "./rate-modal";
import {
  type CurrencyRecord,
  type ForexTransactionRecord,
  type ForexSummary,
  type CompanyRecord,
} from "@/lib/types";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { getCurrencySymbol } from "@/lib/exchange-rates";

interface ForexDashboardProps {
  company: CompanyRecord;
  rates: CurrencyRecord[];
  transactions: ForexTransactionRecord[];
  summary: ForexSummary;
}

export function ForexDashboard({
  company,
  rates,
  transactions,
  summary,
}: ForexDashboardProps) {
  const { t, locale } = useTranslation();
  const isAr = locale === "ar";

  // Search & Filter for foreign currencies
  const [searchQuery, setSearchQuery] = useState("");
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);
  const [showBankDetails, setShowBankDetails] = useState(false);

  // Rate Modal State
  const [rateModalOpen, setRateModalOpen] = useState<boolean>(false);
  const [selectedRate, setSelectedRate] = useState<CurrencyRecord | null>(null);

  // Sync state
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [isSyncing, startSyncTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [togglingCode, setTogglingCode] = useState<string | null>(null);

  // Converter state (Always visible & active)
  const [converterAmount, setConverterAmount] = useState<number>(1000);
  const [converterFrom, setConverterFrom] = useState<string>("EUR");
  const [converterTo, setConverterTo] = useState<string>("MAD");
  const [copied, setCopied] = useState(false);

  // Journal Filter
  const [journalFilter, setJournalFilter] = useState<"all" | "gain" | "perte">("all");

  // Sync handler
  const handleSyncLiveRates = () => {
    startSyncTransition(async () => {
      setSyncStatus(null);
      const res = await syncExchangeRatesAction();
      if (res.success) {
        setSyncStatus(
          isAr
            ? `تم تحديث أسعار الصرف بنجاح (${res.updatedCount} عملة).`
            : `Cours officiels actualisés avec succès (${res.updatedCount} devises synchronisées).`
        );
        setTimeout(() => setSyncStatus(null), 5000);
      } else {
        setSyncStatus(
          isAr
            ? `تعذر التحديث : ${"error" in res ? res.error : "خطأ غير معروف"}`
            : `Erreur de synchronisation : ${"error" in res ? res.error : "Échec"}`
        );
      }
    });
  };

  // Toggle active currency
  const handleToggleActive = async (rate: CurrencyRecord) => {
    setTogglingCode(rate.code);
    const newStatus = rate.est_actif === 1 ? 0 : 1;
    await saveExchangeRateAction({
      code: rate.code,
      nom: rate.nom,
      symbole: rate.symbole,
      taux: Number(rate.taux),
      taux_achat: rate.taux_achat ? Number(rate.taux_achat) : undefined,
      taux_vente: rate.taux_vente ? Number(rate.taux_vente) : undefined,
      source: rate.source,
      est_actif: newStatus,
    });
    setTogglingCode(null);
  };

  // Delete transaction
  const handleDeleteTransaction = (id: number) => {
    const msg = isAr
      ? "هل أنت متأكد من حذف هذه المعاملة من سجل فروقات الصرف؟"
      : "Voulez-vous vraiment supprimer cet enregistrement de gain/perte de change ?";
    if (!confirm(msg)) return;

    startDeleteTransition(async () => {
      await deleteForexTransactionAction(id);
    });
  };

  // Swap converter currencies
  const handleSwapConverter = () => {
    const temp = converterFrom;
    setConverterFrom(converterTo);
    setConverterTo(temp);
  };

  // Choose currency from cards or table
  const handleSelectCurrency = (code: string) => {
    setConverterFrom(code);
    setConverterTo("MAD");
  };

  // Foreign rates without MAD
  const foreignRates = useMemo(() => {
    return rates.filter((r) => r.code !== "MAD");
  }, [rates]);

  // Key primary rates
  const eurRate = useMemo(() => foreignRates.find((r) => r.code === "EUR"), [foreignRates]);
  const usdRate = useMemo(() => foreignRates.find((r) => r.code === "USD"), [foreignRates]);
  const gbpRate = useMemo(() => foreignRates.find((r) => r.code === "GBP"), [foreignRates]);

  // Filtered foreign rates
  const filteredRates = useMemo(() => {
    return foreignRates.filter((r) => {
      if (filterActiveOnly && !r.est_actif) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        r.code.toLowerCase().includes(q) ||
        r.nom.toLowerCase().includes(q) ||
        (r.nom_ar && r.nom_ar.includes(q)) ||
        r.symbole.toLowerCase().includes(q)
      );
    });
  }, [foreignRates, filterActiveOnly, searchQuery]);

  const activeCount = useMemo(() => {
    return foreignRates.filter((r) => r.est_actif === 1).length;
  }, [foreignRates]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    if (journalFilter === "all") return transactions;
    return transactions.filter((tx) => tx.type_resultat === journalFilter);
  }, [transactions, journalFilter]);

  const gainCount = useMemo(() => transactions.filter((tx) => tx.type_resultat === "gain").length, [transactions]);
  const perteCount = useMemo(() => transactions.filter((tx) => tx.type_resultat === "perte").length, [transactions]);

  // Converter calculation
  const fromRate = rates.find((r) => r.code === converterFrom)?.taux || 1.0;
  const toRate = rates.find((r) => r.code === converterTo)?.taux || 1.0;
  const effectiveRate = Number(fromRate) / Number(toRate);
  const convertedAmount = Math.round(converterAmount * effectiveRate * 100) / 100;

  // Copy result handler
  const handleCopyResult = () => {
    const textToCopy = `${formatNumber(convertedAmount)} ${converterTo}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Export CSV
  const exportJournalCSV = () => {
    if (transactions.length === 0) {
      alert(isAr ? "لا توجد معاملات للتصدير." : "Aucune transaction de change à exporter.");
      return;
    }

    const headers = [
      "ID",
      "Date Operation",
      "Date Reglement",
      "Type",
      "Tiers",
      "Piece Ref",
      "Devise",
      "Montant Devise",
      "Taux Initial",
      "Taux Reglement",
      "Contre-valeur Facture (MAD)",
      "Contre-valeur Reglement (MAD)",
      "Ecart de Change (MAD)",
      "Resultat",
      "Compte Comptable",
    ];

    const rows = transactions.map((tx) => [
      tx.id,
      tx.date_operation,
      tx.date_reglement,
      tx.type_operation,
      `"${(tx.tiers_nom || "").replace(/"/g, '""')}"`,
      `"${(tx.reference_piece || "").replace(/"/g, '""')}"`,
      tx.devise,
      tx.montant_devise,
      tx.taux_initial,
      tx.taux_reglement,
      tx.montant_initial_base,
      tx.montant_regle_base,
      tx.ecart_change,
      tx.type_resultat,
      tx.compte_comptable,
    ]);

    const csvContent = [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `journal-gains-pertes-change-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack gap="lg" className="max-w-7xl mx-auto pb-12">
      {/* 1. Standard Haloui Page Heading */}
      <PageHeading
        eyebrow={isAr ? "العملات والأسعار الرسمية" : "Multi-devises & Taux de change"}
        title={isAr ? "أسعار العملات والتحويل الفوري" : "Devises & Taux de Change"}
        description={
          isAr
            ? "متابعة أسعار صرف العملات بالدرهم المغربي (MAD)، حاسبة تحويل فورية وإدارة العملات المفعلة في فواتيركم."
            : "Consultez les cours du jour en Dirhams (MAD), convertissez vos montants instantanément et activez vos devises de facturation."
        }
        actions={
          <Group gap="xs">
            <span className="hidden text-[11.5px] text-slate-500 sm:inline">
              {isAr ? "العملة الأساسية : MAD" : "Référence : MAD"}
            </span>

            <Button
              variant="default"
              size="sm"
              radius="md"
              leftSection={<RefreshCw size={14} className={isSyncing ? "animate-spin" : ""} />}
              onClick={handleSyncLiveRates}
              loading={isSyncing}
            >
              {isAr ? "تحديث الأسعار" : "Actualiser les cours"}
            </Button>

            <Button
              color="dark"
              size="sm"
              radius="md"
              leftSection={<Plus size={14} />}
              onClick={() => {
                setSelectedRate(null);
                setRateModalOpen(true);
              }}
            >
              {isAr ? "عملة جديدة" : "Nouvelle devise"}
            </Button>
          </Group>
        }
      />

      {/* Sync Status Alert */}
      {syncStatus ? (
        <Alert
          color={syncStatus.includes("Erreur") || syncStatus.includes("تعذر") ? "red" : "teal"}
          icon={
            syncStatus.includes("Erreur") || syncStatus.includes("تعذر") ? (
              <AlertTriangle size={18} />
            ) : (
              <CheckCircle2 size={18} />
            )
          }
          radius="xl"
          withCloseButton
          onClose={() => setSyncStatus(null)}
        >
          {syncStatus}
        </Alert>
      ) : null}

      {/* 4 Locked Design-System KPI Tiles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          className="text-left"
          onClick={() => handleSelectCurrency("EUR")}
        >
          <KpiTile
            variant="featured"
            label={isAr ? "اليورو (€)" : "Euro (€)"}
            value={`${eurRate ? Number(eurRate.taux).toFixed(2) : "10.87"} DH`}
            meta={`1 EUR = ${eurRate ? Number(eurRate.taux).toFixed(4) : "10.8732"} MAD`}
          />
        </button>
        <button
          type="button"
          className="text-left"
          onClick={() => handleSelectCurrency("USD")}
        >
          <KpiTile
            label={isAr ? "الدولار الأمريكي ($)" : "Dollar US ($)"}
            value={`${usdRate ? Number(usdRate.taux).toFixed(2) : "9.36"} DH`}
            meta={`1 USD = ${usdRate ? Number(usdRate.taux).toFixed(4) : "9.3645"} MAD`}
          />
        </button>
        <button
          type="button"
          className="text-left"
          onClick={() => handleSelectCurrency("GBP")}
        >
          <KpiTile
            label={isAr ? "الجنيه الإسترليني (£)" : "Livre Sterling (£)"}
            value={`${gbpRate ? Number(gbpRate.taux).toFixed(2) : "12.65"} DH`}
            meta={`1 GBP = ${gbpRate ? Number(gbpRate.taux).toFixed(4) : "12.6510"} MAD`}
          />
        </button>
        <KpiTile
          label={isAr ? "صافي فروقات الصرف" : "Écart de change net"}
          value={`${summary.resultatNet > 0 ? "+" : ""}${formatCurrency(summary.resultatNet)}`}
          meta={
            summary.resultatNet >= 0
              ? isAr
                ? "أرباح إضافية عند التحصيل"
                : "Gains constatés aux règlements"
              : isAr
              ? "فوارق سلبية مسجلة"
              : "Pertes constatées aux règlements"
          }
        />
      </div>

      {/* 3. Main Two-Column Directed Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Column: Express Converter */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">
                {isAr ? "محول فوري للدرهم" : "Convertisseur express"}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-slate-500">
                {isAr ? "حساب سريع دون مغادرة الصفحة" : "Calcul instantané en Dirhams (MAD)"}
              </p>
            </div>
            <span className="text-[11px] font-medium text-emerald-700">
              {isAr ? "مباشر" : "En direct"}
            </span>
          </div>

          <NumberInput
            label={isAr ? "المبلغ المراد تحويله" : "Montant à convertir"}
            placeholder="1000"
            value={converterAmount}
            onChange={(val) => setConverterAmount(typeof val === "number" ? val : 0)}
            min={0.01}
            radius="md"
            size="sm"
            thousandSeparator=" "
          />

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-500">
              {isAr ? "مبالغ سريعة :" : "Montants fréquents"}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[250, 500, 1000, 2500, 5000, 10000].map((amt) => {
                const active = converterAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setConverterAmount(amt)}
                    className={`rounded-md border px-2 py-1.5 text-[11.5px] font-medium tabular-nums transition-colors ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {formatNumber(amt)} {getCurrencySymbol(converterFrom)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-5 items-end gap-2 pt-1">
            <div className="col-span-2">
              <Select
                label={isAr ? "من" : "De"}
                value={converterFrom}
                onChange={(val) => val && setConverterFrom(val)}
                data={rates.map((r) => ({
                  value: r.code,
                  label: `${r.code} (${r.symbole})`,
                }))}
                radius="md"
                size="xs"
              />
            </div>

            <div className="col-span-1 flex justify-center pb-0.5">
              <ActionIcon
                variant="default"
                radius="md"
                size="input-xs"
                onClick={handleSwapConverter}
                title={isAr ? "عكس العملات" : "Inverser"}
              >
                <ArrowRightLeft size={13} />
              </ActionIcon>
            </div>

            <div className="col-span-2">
              <Select
                label={isAr ? "إلى" : "Vers"}
                value={converterTo}
                onChange={(val) => val && setConverterTo(val)}
                data={rates.map((r) => ({
                  value: r.code,
                  label: `${r.code} (${r.symbole})`,
                }))}
                radius="md"
                size="xs"
              />
            </div>
          </div>

          {/* Result Display Box */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-medium text-slate-500">
                {isAr ? "النتيجة المقابلة" : "Contre-valeur calculée"}
              </span>
              <button
                type="button"
                onClick={handleCopyResult}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? (isAr ? "تم النسخ" : "Copié") : isAr ? "نسخ" : "Copier"}
              </button>
            </div>

            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[26px] font-semibold tracking-tight text-slate-900 leading-tight">
                {formatNumber(convertedAmount)}
              </span>
              <span className="text-[13px] font-medium text-slate-600">
                {converterTo === "MAD" ? "DH (MAD)" : converterTo}
              </span>
            </div>

            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              1 {converterFrom} = {effectiveRate.toFixed(4)} {converterTo}
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            {isAr
              ? "تلميح : عند إصدار الفاتورة بالعملة الأجنبية، يتكفل النظام بحساب المعادل بالدرهم تلقائياً للامتثال المحاسبي المغربي."
              : "Lors de la création d'un devis ou d'une facture, choisissez la devise et le cours en MAD est appliqué automatiquement."}
          </p>
        </section>

        {/* Right Column: Clean Currency Directory List */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="space-y-3 border-b border-slate-200 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-slate-900">
                  {isAr ? "العملات المعتمدة للفوترة" : "Devises de facturation"}{" "}
                  <span className="font-normal text-slate-500 tabular-nums">
                    ({activeCount} {isAr ? "مفعلة" : "actives"})
                  </span>
                </h2>
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  {isAr
                    ? "فعل أو عطل العملات المتاحة عند إنشاء الفواتير للزبائن"
                    : "Activez les devises utilisables dans vos devis et factures."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowBankDetails(!showBankDetails)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <SlidersHorizontal size={12} />
                {showBankDetails
                  ? isAr
                    ? "إخفاء أسعار البنك"
                    : "Masquer banques"
                  : isAr
                  ? "أسعار البنك"
                  : "Cours banques"}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <TextInput
                placeholder={isAr ? "بحث عن عملة..." : "Rechercher une devise..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftSection={<Search size={13} className="text-slate-400" />}
                radius="md"
                size="xs"
                className="w-full max-w-xs"
              />

              <Switch
                checked={filterActiveOnly}
                onChange={(e) => setFilterActiveOnly(e.currentTarget.checked)}
                label={isAr ? "المفعلة فقط" : "Actives uniquement"}
                size="xs"
                color="dark"
              />
            </div>
          </div>

          {filteredRates.length === 0 ? (
            <div className="px-6 py-12 text-center text-[12.5px] text-slate-500">
              {isAr ? "لا توجد نتائج مطابقة لبحثك." : "Aucune devise ne correspond à votre recherche."}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredRates.map((rate) => {
                const isSelected = converterFrom === rate.code;
                return (
                  <div
                    key={rate.id}
                    className={`flex flex-col gap-3 px-4 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                      isSelected ? "bg-slate-50" : "hover:bg-slate-50/60"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-800">
                        {rate.symbole}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-1.5">
                          <span className="truncate text-[13px] font-medium text-slate-900">
                            {rate.nom}
                          </span>
                          <span className="text-[11px] text-slate-400">{rate.code}</span>
                        </div>
                        {rate.nom_ar ? (
                          <div className="font-[var(--font-arabic)] text-[11px] text-slate-500">
                            {rate.nom_ar}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="text-left sm:text-right tabular-nums">
                        <div className="text-[13px] font-semibold text-slate-900">
                          {Number(rate.taux).toFixed(2)}{" "}
                          <span className="text-[11px] font-normal text-slate-500">DH</span>
                        </div>
                        <div className="text-[10.5px] text-slate-500">
                          1 {rate.code} = {Number(rate.taux).toFixed(4)} MAD
                        </div>
                        {showBankDetails && (rate.taux_achat || rate.taux_vente) ? (
                          <div className="mt-0.5 text-[10px] text-slate-500">
                            Achat {rate.taux_achat ? Number(rate.taux_achat).toFixed(2) : "—"} · Vente{" "}
                            {rate.taux_vente ? Number(rate.taux_vente).toFixed(2) : "—"}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        <Tooltip label={isAr ? "تفعيل العملة في الفواتير" : "Disponible pour facturer"}>
                          <Switch
                            size="xs"
                            color="dark"
                            checked={rate.est_actif === 1}
                            disabled={togglingCode === rate.code}
                            onChange={() => handleToggleActive(rate)}
                          />
                        </Tooltip>

                        <button
                          type="button"
                          onClick={() => handleSelectCurrency(rate.code)}
                          className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                            isSelected
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {isAr ? "تحويل" : "Calculer"}
                        </button>

                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          radius="md"
                          size="sm"
                          onClick={() => {
                            setSelectedRate(rate);
                            setRateModalOpen(true);
                          }}
                          title={isAr ? "تعديل" : "Modifier"}
                        >
                          <Edit size={13} />
                        </ActionIcon>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 4. Bottom Section: Settlement History & Accounting Gain/Loss Journal */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-900">
              {isAr ? "سجل فوارق الصرف عند التحصيل" : "Historique des règlements & écarts de change"}{" "}
              <span className="font-normal text-slate-500 tabular-nums">
                ({transactions.length})
              </span>
            </h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              {isAr
                ? "مقارنة آلية بين سعر الصرف يوم إصدار الفاتورة ويوم التحصيل البنكي الفعلي"
                : "Différence constatée entre le cours de facturation et le paiement bancaire."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
              {[
                { key: "all" as const, label: `${isAr ? "الكل" : "Tous"} (${transactions.length})` },
                { key: "gain" as const, label: `${isAr ? "أرباح" : "Gains"} (${gainCount})` },
                { key: "perte" as const, label: `${isAr ? "خسائر" : "Pertes"} (${perteCount})` },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setJournalFilter(opt.key)}
                  className={`rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                    journalFilter === opt.key
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Button
              size="xs"
              variant="default"
              radius="md"
              leftSection={<FileSpreadsheet size={13} />}
              onClick={exportJournalCSV}
              disabled={transactions.length === 0}
            >
              {isAr ? "تصدير CSV" : "Exporter CSV"}
            </Button>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
              <Coins size={18} />
            </div>
            <div className="text-[13.5px] font-semibold text-slate-900">
              {isAr ? "لا توجد معاملات مسجلة حالياً" : "Aucun écart de change enregistré"}
            </div>
            <p className="mt-1 max-w-md text-[12px] text-slate-500">
              {isAr
                ? "عند تسجيل سداد لفاتورة بالعملة الأجنبية، سيتم احتساب الفرق المالي وإظهاره هنا تلقائياً."
                : "Lorsqu'une facture en devise est encaissée à un cours différent, le gain ou la perte de change apparaîtra ici."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover>
              <TableThead className="bg-slate-50 text-[11px] font-medium text-slate-500">
                <TableTr>
                  <TableTh className="font-medium text-slate-500">{isAr ? "تاريخ الدفع" : "Date règlement"}</TableTh>
                  <TableTh className="font-medium text-slate-500">{isAr ? "العميل / المعاملة" : "Client / Tiers"}</TableTh>
                  <TableTh className="font-medium text-slate-500">{isAr ? "المبلغ بالعملة" : "Montant devise"}</TableTh>
                  <TableTh className="font-medium text-slate-500">{isAr ? "تطور سعر الصرف" : "Taux facture → règlement"}</TableTh>
                  <TableTh className="font-medium text-slate-500">{isAr ? "الحساب المحاسبي" : "Imputation"}</TableTh>
                  <TableTh className="text-right font-medium text-slate-500">{isAr ? "الأثر المالي (درهم)" : "Écart net (MAD)"}</TableTh>
                  <TableTh className="w-10"></TableTh>
                </TableTr>
              </TableThead>
                <TableTbody>
                  {filteredTransactions.map((tx) => {
                    const isGain = tx.type_resultat === "gain";
                    return (
                      <TableTr key={tx.id}>
                        <TableTd>
                          <Text size="xs" fw={700}>
                            {formatDate(tx.date_reglement)}
                          </Text>
                          <Text size="10px" c="dimmed">
                            {isAr ? "حررت في :" : "Facturé le :"} {formatDate(tx.date_operation)}
                          </Text>
                        </TableTd>

                        <TableTd>
                          <Text size="xs" fw={800}>
                            {tx.tiers_nom}
                          </Text>
                          <Text size="11px" c="dimmed" className="font-mono">
                            {tx.reference_piece || "Règlement"}
                          </Text>
                        </TableTd>

                        <TableTd>
                          <Text size="xs" fw={800} className="font-mono">
                            {formatNumber(tx.montant_devise)} {getCurrencySymbol(tx.devise)}
                          </Text>
                        </TableTd>

                        <TableTd>
                          <div className="flex items-center gap-1 font-mono text-xs">
                            <span className="text-[var(--muted)]">{Number(tx.taux_initial).toFixed(4)}</span>
                            <span className="text-[var(--muted)]">➔</span>
                            <span className={isGain ? "text-teal-600 font-bold" : "text-rose-600 font-bold"}>
                              {Number(tx.taux_reglement).toFixed(4)}
                            </span>
                          </div>
                        </TableTd>

                        <TableTd>
                          <Badge
                            color={isGain ? "teal" : "rose"}
                            variant="light"
                            size="sm"
                            className="font-mono font-bold"
                          >
                            {tx.compte_comptable === "7331"
                              ? isAr ? "7331 - ربح صرف" : "7331 - Gain de change"
                              : isAr ? "6331 - خسارة صرف" : "6331 - Perte de change"}
                          </Badge>
                        </TableTd>

                        <TableTd className="text-right">
                          <span
                            className={`font-mono text-sm font-black ${
                              isGain ? "text-teal-600" : "text-rose-600"
                            }`}
                          >
                            {isGain ? "+" : "-"}
                            {formatCurrency(Math.abs(tx.ecart_change))}
                          </span>
                        </TableTd>

                        <TableTd className="text-right">
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="sm"
                            onClick={() => handleDeleteTransaction(tx.id)}
                            disabled={isDeleting}
                            title={isAr ? "حذف السجل" : "Supprimer"}
                          >
                            <Trash2 size={13} />
                          </ActionIcon>
                        </TableTd>
                      </TableTr>
                    );
                  })}
                </TableTbody>
              </Table>
            </div>
          )}
      </section>

      {/* Rate Edit / Create Modal */}
      <RateModal
        opened={rateModalOpen}
        onClose={() => {
          setRateModalOpen(false);
          setSelectedRate(null);
        }}
        rate={selectedRate}
        locale={locale}
      />
    </Stack>
  );
}
