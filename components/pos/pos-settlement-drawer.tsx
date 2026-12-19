"use client";

import * as React from "react";
import { validerBonAchatAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type CaisseModeReglement, type PaiementPartiel } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { Modal } from "@mantine/core";
import {
  Banknote,
  Building2,
  Check,
  CreditCard,
  FileText,
  Gift,
  Trash2,
} from "lucide-react";

export type PosTenderMethod =
  | "especes"
  | "carte"
  | "cheque"
  | "bon_achat"
  | "virement";

interface TenderEntry {
  id: string;
  method: PosTenderMethod;
  label: string;
  amount: number;
  reference?: string;
}

const METHOD_META: Record<
  PosTenderMethod,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  especes: { label: "Espèces", icon: Banknote },
  carte: { label: "Carte TPE", icon: CreditCard },
  cheque: { label: "Chèque", icon: FileText },
  bon_achat: { label: "Bon d'achat", icon: Gift },
  virement: { label: "Virement", icon: Building2 },
};

const BANKNOTES = [200, 100, 50, 20];
const COINS = [10, 5, 2, 1, 0.5];

export function PosSettlementDrawer({
  open,
  onClose,
  total,
  currencySymbol = "MAD",
  initialMethod = "especes",
  initialCashAmount = null,
  submitting = false,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  total: number;
  currencySymbol?: string;
  initialMethod?: PosTenderMethod;
  initialCashAmount?: number | null;
  submitting?: boolean;
  onConfirm: (payload: {
    modeReglement: CaisseModeReglement;
    montantPaye: number;
    paiementsPartiels?: PaiementPartiel[];
    bonAchatReference?: string;
  }) => void;
}) {
  const [activeMethod, setActiveMethod] =
    React.useState<PosTenderMethod>(initialMethod);
  const [entries, setEntries] = React.useState<TenderEntry[]>([]);
  const [customAmount, setCustomAmount] = React.useState<string>("");
  const [reference, setReference] = React.useState<string>("");
  const [bonStatus, setBonStatus] = React.useState<{
    loading: boolean;
    valid?: boolean;
    message?: string;
    montantRestant?: number;
  }>({ loading: false });

  React.useEffect(() => {
    if (!open) return;
    setActiveMethod(initialMethod);
    setReference("");
    setCustomAmount("");
    setBonStatus({ loading: false });
    if (initialCashAmount && initialCashAmount > 0) {
      setEntries([
        {
          id: `init-${Date.now()}`,
          method: initialMethod,
          label: METHOD_META[initialMethod].label,
          amount: Number(initialCashAmount.toFixed(2)),
        },
      ]);
    } else {
      setEntries([]);
    }
  }, [open, initialMethod, initialCashAmount]);

  const paidTotal = React.useMemo(
    () => Number(entries.reduce((sum, e) => sum + e.amount, 0).toFixed(2)),
    [entries]
  );
  const remainingDue = Math.max(0, Number((total - paidTotal).toFixed(2)));
  const changeDue = Math.max(0, Number((paidTotal - total).toFixed(2)));

  const addTender = (method: PosTenderMethod, amount: number, ref?: string) => {
    if (amount <= 0) return;
    setEntries((prev) => {
      const existingIdx = prev.findIndex((e) => e.method === method);
      if (existingIdx >= 0 && method === "especes" && !ref) {
        const copy = [...prev];
        copy[existingIdx] = {
          ...copy[existingIdx],
          amount: Number((copy[existingIdx].amount + amount).toFixed(2)),
        };
        return copy;
      }
      return [
        ...prev,
        {
          id: `${method}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          method,
          label: METHOD_META[method].label,
          amount: Number(amount.toFixed(2)),
          reference: ref,
        },
      ];
    });
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleCheckBonAchat = async () => {
    const code = reference.trim();
    if (!code) return;
    setBonStatus({ loading: true });
    try {
      const res = await validerBonAchatAction(code);
      if (res.success && res.valide && res.bon && res.bon.montant_restant > 0) {
        const applicable = Math.min(
          res.bon.montant_restant,
          remainingDue > 0 ? remainingDue : total
        );
        setBonStatus({
          loading: false,
          valid: true,
          message: `Bon valide · solde ${formatNumber(res.bon.montant_restant)} ${currencySymbol}`,
          montantRestant: res.bon.montant_restant,
        });
        setCustomAmount(String(applicable));
      } else {
        setBonStatus({
          loading: false,
          valid: false,
          message: res.message || "Bon d'achat invalide ou épuisé",
        });
      }
    } catch {
      setBonStatus({
        loading: false,
        valid: false,
        message: "Erreur lors de la vérification du bon",
      });
    }
  };

  const canConfirm = total === 0 || paidTotal + 0.001 >= total;

  const handleConfirm = () => {
    if (!canConfirm) return;
    const uniqueMethods = new Set(entries.map((e) => e.method));
    if (uniqueMethods.size > 1 || entries.length > 1) {
      let cashSurplus = changeDue;
      const paiementsPartiels: PaiementPartiel[] = entries.map((e) => {
        if (e.method === "especes" && cashSurplus > 0) {
          const applied = Math.max(0, Number((e.amount - cashSurplus).toFixed(2)));
          const rendu = Number((e.amount - applied).toFixed(2));
          cashSurplus = Math.max(0, Number((cashSurplus - rendu).toFixed(2)));
          return {
            mode: "especes",
            montant: applied,
            montant_recu: e.amount,
            montant_rendu: rendu,
            reference: e.reference,
          };
        }
        return {
          mode: e.method,
          montant: e.amount,
          reference: e.reference,
        };
      });
      onConfirm({
        modeReglement: "mixte",
        montantPaye: paidTotal,
        paiementsPartiels,
        bonAchatReference: entries.find((e) => e.method === "bon_achat")?.reference,
      });
      return;
    }

    const single = entries[0];
    onConfirm({
      modeReglement: single?.method || activeMethod,
      montantPaye: paidTotal || total,
      bonAchatReference: single?.method === "bon_achat" ? single.reference : undefined,
    });
  };

  return (
    <Modal
      opened={open}
      onClose={onClose}
      size="lg"
      radius="lg"
      padding="lg"
      title={
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
            Encaissement · Multi-règlement
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Left: Receipt-style Tender Ledger */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-3.5 md:col-span-5">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Règlements saisis
              </span>
              {entries.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setEntries([])}
                  className="text-[11px] font-medium text-rose-600 hover:underline"
                >
                  Effacer
                </button>
              ) : null}
            </div>

            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
              {entries.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--card)]/60 px-3 py-6 text-center text-xs text-[var(--muted)]">
                  Sélectionnez un billet, une pièce ou un mode de règlement.
                </div>
              ) : (
                entries.map((entry) => {
                  const Icon = METHOD_META[entry.method].icon;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <span className="font-medium text-[var(--foreground)]">
                            {entry.label}
                          </span>
                          {entry.reference ? (
                            <span className="block truncate text-[10px] text-[var(--muted)]">
                              {entry.reference}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                          {formatNumber(entry.amount)} {currencySymbol}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeEntry(entry.id)}
                          aria-label="Retirer"
                          className="rounded p-1 text-[var(--muted)] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-3 text-xs">
            <div className="flex justify-between text-[var(--muted)]">
              <span>Total ticket</span>
              <span className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                {formatNumber(total)} {currencySymbol}
              </span>
            </div>
            <div className="flex justify-between text-[var(--muted)]">
              <span>Montant réglé</span>
              <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                {formatNumber(paidTotal)} {currencySymbol}
              </span>
            </div>
            <div className="flex justify-between pt-1.5 text-sm font-semibold">
              <span className="text-[var(--foreground)]">
                {changeDue > 0 ? "Rendu monnaie" : "Reste à payer"}
              </span>
              <span
                className={cn(
                  "tabular-nums-lining",
                  changeDue > 0
                    ? "text-emerald-600"
                    : remainingDue > 0
                    ? "text-rose-600"
                    : "text-emerald-600"
                )}
              >
                {formatNumber(changeDue > 0 ? changeDue : remainingDue)}{" "}
                {currencySymbol}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Method Switcher + Banknotes/Coins */}
        <div className="flex flex-col gap-3 md:col-span-7">
          <div className="grid grid-cols-5 gap-1.5">
            {(Object.keys(METHOD_META) as PosTenderMethod[]).map((m) => {
              const Icon = METHOD_META[m].icon;
              const isActive = activeMethod === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setActiveMethod(m);
                    setBonStatus({ loading: false });
                  }}
                  className={cn(
                    "motion-press flex h-14 flex-col items-center justify-center gap-1 rounded-lg border px-1 text-[11px] font-medium transition-colors",
                    isActive
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                      : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]/40"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate">{METHOD_META[m].label.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>

          {activeMethod === "especes" ? (
            <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Billets ({currencySymbol})
                </span>
                <button
                  type="button"
                  onClick={() => addTender("especes", remainingDue > 0 ? remainingDue : total)}
                  className="motion-press rounded-md border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/15"
                >
                  Montant exact ({formatNumber(remainingDue > 0 ? remainingDue : total)})
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {BANKNOTES.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => addTender("especes", val)}
                    className="motion-press h-12 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-sm font-semibold tabular-nums-lining text-[var(--foreground)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/5"
                  >
                    {val}
                  </button>
                ))}
              </div>
              <div>
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Pièces ({currencySymbol})
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {COINS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => addTender("especes", val)}
                      className="motion-press h-10 rounded-lg border border-[var(--border)] bg-[var(--card)] text-xs font-semibold tabular-nums-lining text-[var(--foreground)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/5"
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
              {activeMethod === "bon_achat" ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Code du bon d&apos;achat / avoir
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Ex: BA-2026-0001"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void handleCheckBonAchat()}
                      disabled={bonStatus.loading || !reference.trim()}
                    >
                      Vérifier
                    </Button>
                  </div>
                  {bonStatus.message ? (
                    <p
                      className={cn(
                        "text-xs",
                        bonStatus.valid ? "text-emerald-600" : "text-rose-600"
                      )}
                    >
                      {bonStatus.message}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--foreground)]">
                    Référence (optionnel)
                  </label>
                  <Input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder={
                      activeMethod === "cheque"
                        ? "N° chèque / banque"
                        : activeMethod === "carte"
                        ? "N° autorisation TPE"
                        : "Réf. virement"
                    }
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--foreground)]">
                  Montant à encaisser ({currencySymbol})
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder={String(remainingDue > 0 ? remainingDue : total)}
                    className="tabular-nums-lining"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      const amt =
                        parseFloat(customAmount) ||
                        (remainingDue > 0 ? remainingDue : total);
                      addTender(activeMethod, amt, reference.trim() || undefined);
                      setCustomAmount("");
                      setReference("");
                    }}
                  >
                    Ajouter
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={!canConfirm || submitting}
              onClick={handleConfirm}
            >
              <Check className="h-3.5 w-3.5" />
              {submitting ? "Validation..." : "Valider & Encaisser"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
