"use client";

import React, { useState } from "react";
import {
  Badge,
  Button,
  Divider,
  Group,
  Menu,
  Paper,
  Progress,
  Select,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  Plus,
  Printer,
  Scale,
  Sparkles,
  Trash2,
  UploadCloud,
  Zap,
} from "lucide-react";
import { KpiTile } from "@/components/app-ui/kpi-tile";
import { PageHeading } from "@/components/page-heading";
import { useTranslation } from "@/lib/i18n";
import { autoReconcileAction, deleteBankStatementAction } from "@/app/actions";
import { BankImportModal } from "./bank-import-modal";
import { BankAccountsModal } from "./bank-accounts-modal";
import { ReconciliationSplitView } from "./reconciliation-split-view";
import {
  type BankAccountRecord,
  type BankStatementRecord,
  type BankOperationRecord,
  type ReconciliationStats,
  type BranchRecord,
} from "@/lib/types";

interface ReconciliationDashboardProps {
  accounts: BankAccountRecord[];
  activeAccount: BankAccountRecord | null;
  statements: BankStatementRecord[];
  activeStatement: BankStatementRecord | null;
  operations: BankOperationRecord[];
  stats: ReconciliationStats;
  invoices: Array<{
    id: number;
    numero: number;
    date: string;
    total_ttc: number;
    reste: number;
    client_name?: string;
  }>;
  branches: BranchRecord[];
}

export function ReconciliationDashboard({
  accounts,
  activeAccount,
  statements,
  activeStatement,
  operations,
  stats,
  invoices,
  branches,
}: ReconciliationDashboardProps) {
  const { t, locale } = useTranslation();
  const isRtl = locale === "ar";

  // Modals
  const [importModalOpened, setImportModalOpened] = useState(false);
  const [accountsModalOpened, setAccountsModalOpened] = useState(false);
  const [autoReconcileLoading, setAutoReconcileLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Switch statement or account via navigation
  const handleAccountChange = (accId: string | null) => {
    if (!accId) return;
    window.location.href = `/rapprochement-bancaire?accountId=${accId}`;
  };

  const handleStatementChange = (stmtId: string | null) => {
    if (!stmtId) return;
    window.location.href = `/rapprochement-bancaire?accountId=${activeAccount?.id}&statementId=${stmtId}`;
  };

  // Run Auto Reconcile
  const handleRunAutoReconcile = async () => {
    if (!activeStatement) return;
    setAutoReconcileLoading(true);
    setNotification(null);

    const res = await autoReconcileAction(activeStatement.id, 85);
    setAutoReconcileLoading(false);

    if (res.success) {
      setNotification({ type: "success", message: res.message });
    } else {
      setNotification({ type: "error", message: res.error || "Erreur de rapprochement." });
    }
  };

  // Delete Statement
  const handleDeleteStatement = async () => {
    if (!activeStatement) return;
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce relevé bancaire ? Les écritures rapprochées seront rétablies.")) {
      return;
    }
    const res = await deleteBankStatementAction(activeStatement.id);
    if (res.success) {
      window.location.href = `/rapprochement-bancaire?accountId=${activeAccount?.id}`;
    }
  };

  // Print PV de rapprochement
  const handlePrintReport = () => {
    if (!activeStatement) return;
    window.open(`/print/rapprochement/${activeStatement.id}`, "_blank");
  };

  const isBalanced = Math.abs(stats.ecartRapprochement) < 0.01;

  return (
    <div className="space-y-6 pb-12" dir={isRtl ? "rtl" : "ltr"}>
      {/* Top Header */}
      <PageHeading
        title={isRtl ? "المطابقة والتسوية البنكية" : "Rapprochement Bancaire"}
        description={
          isRtl
            ? "مطابقة كشوفات الحسابات البنكية (OFX, QIF, CSV) مع الفواتير والمصاريف الداخلية"
            : "Réconciliation continue entre les relevés bancaires (OFX, QIF, CSV) et les écritures commerciales."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="default"
              radius="md"
              onClick={() => setAccountsModalOpened(true)}
              leftSection={<Building2 size={15} />}
            >
              {isRtl ? "الحسابات البنكية" : "Comptes bancaires"}
            </Button>

            <Button
              size="sm"
              color="dark"
              radius="md"
              onClick={() => setImportModalOpened(true)}
              leftSection={<UploadCloud size={15} />}
            >
              {isRtl ? "استيراد كشف بنكي" : "Importer un relevé"}
            </Button>

            {activeStatement && (
              <>
                <Button
                  size="sm"
                  variant="light"
                  color="dark"
                  radius="md"
                  loading={autoReconcileLoading}
                  onClick={handleRunAutoReconcile}
                  leftSection={<Zap size={15} />}
                >
                  {isRtl ? "مطابقة تلقائية (85%+)" : "Rapprochement auto"}
                </Button>

                <Button
                  size="sm"
                  variant="default"
                  radius="md"
                  onClick={handlePrintReport}
                  leftSection={<Printer size={15} />}
                >
                  {isRtl ? "طباعة المحضر (PV)" : "Imprimer l'état"}
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Notifications */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center justify-between shadow-xs ${
            notification.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-neutral-400 hover:text-neutral-600"
          >
            ×
          </button>
        </div>
      )}

      {/* Active Account Banner & Relevé Selector */}
      <Paper p="md" radius="lg" withBorder className="bg-neutral-50/70">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-neutral-200 flex items-center justify-center font-bold text-neutral-800 shadow-2xs">
              {activeAccount?.nom_banque.slice(0, 2).toUpperCase() || "BK"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Text fw={700} size="sm" className="text-neutral-900">
                  {activeAccount?.nom_banque} — {activeAccount?.intitule_compte}
                </Text>
                <Badge variant="light" color="blue" size="xs">
                  {activeAccount?.devise || "MAD"}
                </Badge>
              </div>
              <div className="font-mono text-xs text-neutral-500 mt-0.5">
                RIB: {activeAccount?.rib || "— Non configuré —"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Account Switcher Dropdown */}
            {accounts.length > 1 && (
              <Select
                size="xs"
                data={accounts.map((acc) => ({
                  value: String(acc.id),
                  label: `${acc.nom_banque} (${acc.intitule_compte})`,
                }))}
                value={activeAccount ? String(activeAccount.id) : null}
                onChange={handleAccountChange}
                placeholder="Changer de compte..."
                className="w-56"
              />
            )}

            {/* Statement Switcher Dropdown */}
            {statements.length > 0 ? (
              <Select
                size="xs"
                data={statements.map((s) => ({
                  value: String(s.id),
                  label: `${s.nom_fichier} (${s.nb_rapprochees}/${s.nb_operations} lettrées)`,
                }))}
                value={activeStatement ? String(activeStatement.id) : null}
                onChange={handleStatementChange}
                placeholder="Sélectionner un relevé..."
                className="w-64"
              />
            ) : (
              <span className="text-[11.5px] text-slate-500">
                Aucun relevé importé sur ce compte
              </span>
            )}

            {activeStatement && (
              <Button
                size="xs"
                variant="subtle"
                color="red"
                onClick={handleDeleteStatement}
                title="Supprimer ce relevé"
              >
                <Trash2 size={14} />
              </Button>
            )}
          </div>
        </div>
      </Paper>

      {/* 5 Locked Design-System KPI Tiles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile
          variant="featured"
          label={isRtl ? "رصيد الكشف البنكي" : "Solde relevé"}
          value={`${stats.soldeReleve.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} MAD`}
          meta={
            activeStatement
              ? `Au terme (${activeStatement.format_fichier})`
              : "Solde actuel en compte"
          }
        />
        <KpiTile
          label={isRtl ? "الرصيد المطابق (Comptable)" : "Solde rapproché"}
          value={`${stats.soldeRapproche.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} MAD`}
          meta="Écritures confirmées"
        />
        <KpiTile
          label={isRtl ? "فارق المطابقة" : "Écart de rapprochement"}
          value={`${stats.ecartRapprochement.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} MAD`}
          meta={
            isBalanced
              ? isRtl
                ? "متطابق تماماً"
                : "Équilibré"
              : isRtl
              ? "يحتاج تسوية"
              : "À réconcilier"
          }
        />
        <KpiTile
          label={isRtl ? "نسبة المطابقة" : "Taux de lettrage"}
          value={`${stats.tauxRapprochementPercent}%`}
          meta={`${stats.nbRapprochees} / ${stats.totalOperations} opérations`}
        />
        <KpiTile
          label={isRtl ? "عمليات قيد الانتظار" : "En attente"}
          value={String(stats.nbEnAttente)}
          meta={
            stats.nbEnAttente === 0
              ? isRtl
                ? "الكل مطابق"
                : "Tout est lettré"
              : stats.nbSuggeres > 0
              ? `${stats.nbSuggeres} suggérée(s)`
              : "À rapprocher"
          }
        />
      </div>

      {/* Main Reconciliation Split View */}
      {activeStatement ? (
        <ReconciliationSplitView
          operations={operations}
          availableInvoices={invoices}
          branches={branches}
          isRtl={isRtl}
        />
      ) : (
        <Paper p="xl" radius="lg" withBorder className="text-center py-16 bg-white shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto mb-4">
            <UploadCloud size={32} />
          </div>
          <h3 className="text-base font-bold text-neutral-800 mb-1">
            {isRtl ? "لا يوجد أي كشف بنكي معروض" : "Aucun relevé bancaire actif"}
          </h3>
          <p className="text-xs text-neutral-500 max-w-md mx-auto mb-5 leading-relaxed">
            {isRtl
              ? "قم باستيراد كشف حساب بنكي بصيغة OFX أو QIF أو CSV لمطابقة العمليات تلقائياً مع الفواتير والمصاريف."
              : "Importez un relevé bancaire au format OFX, QIF ou CSV pour lancer le rapprochement automatique de vos règlements et dépenses."}
          </p>
          <Button
            variant="filled"
            color="dark"
            onClick={() => setImportModalOpened(true)}
            leftSection={<UploadCloud size={16} />}
            className="rounded-lg shadow-xs"
          >
            {isRtl ? "استيراد كشف بنكي الآن" : "Importer un premier relevé"}
          </Button>
        </Paper>
      )}

      {/* Modals */}
      <BankImportModal
        opened={importModalOpened}
        onClose={() => setImportModalOpened(false)}
        accounts={accounts}
        selectedAccountId={activeAccount?.id}
        onImportSuccess={(newStmtId) => {
          window.location.href = `/rapprochement-bancaire?accountId=${activeAccount?.id}&statementId=${newStmtId}`;
        }}
        isRtl={isRtl}
      />

      <BankAccountsModal
        opened={accountsModalOpened}
        onClose={() => setAccountsModalOpened(false)}
        accounts={accounts}
        isRtl={isRtl}
      />
    </div>
  );
}
