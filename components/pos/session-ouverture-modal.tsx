"use client";

import { useState } from "react";
import {
  Modal,
  NumberInput,
  Alert,
  Collapse,
} from "@mantine/core";
import { Calculator, AlertCircle } from "lucide-react";

import { ouvrirSessionCaisseAction } from "@/app/actions";
import { formatNumber } from "@/lib/utils";
import type { CaisseSessionRecord, DenominationsComptage } from "@/lib/types";

interface SessionOuvertureModalProps {
  opened: boolean;
  onClose: () => void;
  branchId: number;
  branchName: string;
  onSessionOpened: (session: CaisseSessionRecord) => void;
}

export function SessionOuvertureModal({
  opened,
  branchId,
  branchName,
  onSessionOpened,
}: SessionOuvertureModalProps) {
  const [fondDirect, setFondDirect] = useState<number | string>(500);
  const [showDenominations, setShowDenominations] = useState(false);
  const [denominations, setDenominations] = useState<DenominationsComptage>({
    billets200: 0,
    billets100: 2,
    billets50: 4,
    billets20: 5,
    pieces10: 0,
    pieces5: 0,
    pieces2: 0,
    pieces1: 0,
    autre: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const totalDenominations =
    (denominations.billets200 || 0) * 200 +
    (denominations.billets100 || 0) * 100 +
    (denominations.billets50 || 0) * 50 +
    (denominations.billets20 || 0) * 20 +
    (denominations.pieces10 || 0) * 10 +
    (denominations.pieces5 || 0) * 5 +
    (denominations.pieces2 || 0) * 2 +
    (denominations.pieces1 || 0) * 1 +
    (denominations.autre || 0);

  const finalFondInitial = showDenominations
    ? totalDenominations
    : Number(fondDirect) || 0;

  const handleQuickPreset = (amount: number) => {
    setFondDirect(amount);
    setShowDenominations(false);
  };

  const handleSubmit = async () => {
    setErrorMsg("");
    if (finalFondInitial < 0) {
      setErrorMsg("Le fond de caisse ne peut pas être négatif.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await ouvrirSessionCaisseAction({
        branchId,
        fondInitial: finalFondInitial,
        detailsFondJson: showDenominations ? JSON.stringify(denominations) : "",
      });

      if (res.success && res.session) {
        onSessionOpened(res.session);
      } else {
        setErrorMsg(res.error || "Impossible d'ouvrir la session.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={() => {}}
      withCloseButton={false}
      closeOnClickOutside={false}
      closeOnEscape={false}
      size={400}
      radius="md"
      centered
      padding={20}
      overlayProps={{ backgroundOpacity: 0.42, blur: 2 }}
      styles={{
        content: {
          backgroundColor: "var(--card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
        },
        body: { backgroundColor: "var(--card)", padding: 20 },
      }}
    >
      <div className="space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Ouverture de caisse
          </h2>
          <p className="text-[12px] text-slate-500">{branchName}</p>
        </div>

        {errorMsg && (
          <Alert
            icon={<AlertCircle size={14} />}
            color="red"
            variant="light"
            radius="sm"
            p="xs"
            styles={{ message: { fontSize: 12 } }}
          >
            {errorMsg}
          </Alert>
        )}

        <div className="space-y-2.5">
          <NumberInput
            label="Fond de caisse initial"
            value={showDenominations ? totalDenominations : fondDirect}
            onChange={setFondDirect}
            disabled={showDenominations}
            min={0}
            step={50}
            size="sm"
            radius="sm"
            suffix=" DH"
            thousandSeparator=" "
            decimalScale={2}
            styles={{
              label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 6 },
              input: {
                height: 40,
                fontSize: 15,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
                color: "#0f172a",
              },
            }}
          />

          <div className="flex items-center gap-1.5">
            {[200, 300, 500, 1000].map((amt) => {
              const active = !showDenominations && Number(fondDirect) === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickPreset(amt)}
                  className={`h-7 flex-1 rounded-md border text-[12px] font-medium tabular-nums transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {amt === 1000 ? "1 000" : amt}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowDenominations((v) => !v)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                showDenominations
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
              title="Comptage par billets et pièces"
            >
              <Calculator size={12} />
              Détail
            </button>
          </div>
        </div>

        <Collapse in={showDenominations}>
          <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
              <span>Billets &amp; pièces</span>
              <span className="tabular-nums font-semibold text-slate-900">
                {formatNumber(totalDenominations)} DH
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <NumberInput
                size="xs"
                label="200 DH"
                value={denominations.billets200 || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, billets200: Number(v) || 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="100 DH"
                value={denominations.billets100 || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, billets100: Number(v) || 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="50 DH"
                value={denominations.billets50 || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, billets50: Number(v) || 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="20 DH"
                value={denominations.billets20 || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, billets20: Number(v) || 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="10 DH"
                value={denominations.pieces10 || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, pieces10: Number(v) || 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="5 DH"
                value={denominations.pieces5 || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, pieces5: Number(v) || 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="1 & 2 DH"
                value={(denominations.pieces1 || 0) + (denominations.pieces2 || 0) * 2}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, pieces1: Number(v) || 0, pieces2: 0 }))
                }
              />
              <NumberInput
                size="xs"
                label="Autre"
                value={denominations.autre || 0}
                min={0}
                onChange={(v) =>
                  setDenominations((prev) => ({ ...prev, autre: Number(v) || 0 }))
                }
              />
            </div>
          </div>
        </Collapse>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleSubmit}
          className="h-9 w-full rounded-md bg-slate-900 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 tabular-nums"
        >
          {isSubmitting
            ? "Ouverture..."
            : `Ouvrir la caisse · ${formatNumber(finalFondInitial)} DH`}
        </button>
      </div>
    </Modal>
  );
}
