"use client";

import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { Check, Loader2, RefreshCw, Scale, Usb, Zap } from "lucide-react";
import { type PosProductItem } from "@/components/pos/pos-terminal";
import { formatNumber } from "@/lib/utils";

interface BalanceModalProps {
  opened: boolean;
  onClose: () => void;
  products: PosProductItem[];
  preselectedProduct?: PosProductItem | null;
  onAddWeighedItem: (product: PosProductItem, weightKg: number) => void;
}

export function BalanceModal({
  opened,
  onClose,
  products,
  preselectedProduct,
  onAddWeighedItem,
}: BalanceModalProps) {
  // Liste des produits vendus au poids (ou ayant unité kg/g)
  const weightProducts = products.filter(
    (p) =>
      (p as any).vendu_au_poids === 1 ||
      ["kg", "g", "kilo", "kilogramme", "vrac"].includes((p.unite || "").toLowerCase()) ||
      (p as any).code_plu
  );

  const [selectedProdId, setSelectedProdId] = useState<string>(
    preselectedProduct ? String(preselectedProduct.id) : weightProducts[0] ? String(weightProducts[0].id) : ""
  );

  useEffect(() => {
    if (preselectedProduct) {
      setSelectedProdId(String(preselectedProduct.id));
    } else if (weightProducts[0] && !selectedProdId) {
      setSelectedProdId(String(weightProducts[0].id));
    }
  }, [preselectedProduct, weightProducts]);

  const selectedProduct = products.find((p) => String(p.id) === selectedProdId);

  // --- ÉTAT BALANCE ---
  const [currentWeight, setCurrentWeight] = useState<number>(0.0);
  const [tare, setTare] = useState<number>(0.0);
  const [isStable, setIsStable] = useState<boolean>(true);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isReadingSerial, setIsReadingSerial] = useState<boolean>(false);
  const [serialError, setSerialError] = useState<string>("");

  const portRef = useRef<any>(null);
  const readerRef = useRef<any>(null);

  // Déconnexion lors de la fermeture
  useEffect(() => {
    if (!opened) {
      // Réinitialiser le poids si non connecté physiquement
      if (!isConnected) {
        setCurrentWeight(0);
        setTare(0);
      }
    }
  }, [opened, isConnected]);

  // Poids net = Max(0, Poids brut - Tare)
  const netWeight = Math.max(0, Math.round((currentWeight - tare) * 1000) / 1000);
  const unitPrice = selectedProduct?.prix_ttc || 0;
  const totalPrice = Math.round(netWeight * unitPrice * 100) / 100;

  // --- CONNEXION SÉRIE PHYSIQUE (Web Serial API) ---
  const handleConnectSerial = async () => {
    if (!("serial" in navigator)) {
      setSerialError("L'API Web Serial n'est pas supportée par ce navigateur. Utilisez Chrome ou Edge.");
      return;
    }

    try {
      setSerialError("");
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600, dataBits: 8, stopBits: 1, parity: "none" });
      portRef.current = port;
      setIsConnected(true);
      setIsReadingSerial(true);

      const textDecoder = new TextDecoderStream();
      port.readable.pipeTo(textDecoder.writable);
      const reader = textDecoder.readable.getReader();
      readerRef.current = reader;

      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += value;
          const lines = buffer.split(/[\r\n]+/);
          buffer = lines.pop() || "";

          for (const line of lines) {
            // Extraction regex classique protocole NCI / Toledo / Dibal : "ST,GS,+  1.250kg" ou "1.250"
            const match = line.match(/([+-]?\s*\d+\.\d{2,3})/);
            if (match) {
              const weightParsed = parseFloat(match[1].replace(/\s+/g, ""));
              if (!isNaN(weightParsed)) {
                setCurrentWeight(Math.max(0, weightParsed));
                setIsStable(line.includes("ST") || !line.includes("US"));
              }
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "NotFoundError") {
        setSerialError(err.message || "Erreur de communication avec la balance");
      }
      setIsConnected(false);
      setIsReadingSerial(false);
    }
  };

  const handleDisconnectSerial = async () => {
    try {
      if (readerRef.current) {
        await readerRef.current.cancel();
      }
      if (portRef.current) {
        await portRef.current.close();
      }
    } catch {
      // Ignorer
    }
    setIsConnected(false);
    setIsReadingSerial(false);
  };

  // --- SIMULATION / AJUSTEMENT MANUEL DU POIDS ---
  const handleAddWeight = (deltaGrams: number) => {
    setCurrentWeight((prev) => Math.max(0, Math.round((prev + deltaGrams / 1000) * 1000) / 1000));
  };

  const handleZero = () => {
    setCurrentWeight(0);
    setTare(0);
  };

  const handleTare = () => {
    setTare(currentWeight);
  };

  // --- VALIDATION DE LA PESÉE ---
  const handleConfirm = () => {
    if (!selectedProduct || netWeight <= 0) return;
    onAddWeighedItem(selectedProduct, netWeight);
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      size={460}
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
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Balance &amp; pesée
            </h2>
            <p className="text-[12px] text-slate-500">
              {isConnected
                ? isStable
                  ? "USB connectée · poids stable"
                  : "USB connectée · en mouvement"
                : "Mode simulation"}
            </p>
          </div>
          {!isConnected ? (
            <button
              type="button"
              onClick={handleConnectSerial}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Usb size={12} />
              Connecter USB
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDisconnectSerial}
              className="inline-flex h-7 items-center rounded-md border border-red-200 bg-white px-2.5 text-[12px] font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap"
            >
              Déconnecter
            </button>
          )}
        </div>

        {serialError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
            {serialError}
          </p>
        )}

        {/* Product select */}
        <Select
          label="Article à peser"
          data={weightProducts.map((p) => ({
            value: String(p.id),
            label: `${p.designation} (${formatNumber(p.prix_ttc)} DH / ${p.unite || "kg"}) · ${p.ref}${(p as any).code_plu ? ` [PLU ${(p as any).code_plu}]` : ""}`,
          }))}
          value={selectedProdId}
          onChange={(val) => setSelectedProdId(val || "")}
          searchable
          placeholder="Chercher un article au poids..."
          nothingFoundMessage="Aucun article au poids trouvé"
          size="sm"
          radius="sm"
          styles={{
            label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 },
            input: { fontSize: 13 },
          }}
        />

        {/* Quiet numeric readout */}
        <div className="rounded-md border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <div className="text-[11px] font-medium text-slate-500">Poids net</div>
              <div className="text-[24px] font-semibold tracking-tight tabular-nums text-slate-900 leading-tight">
                {netWeight.toFixed(3)}{" "}
                <span className="text-[13px] font-normal text-slate-500">kg</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500">Total TTC</div>
              <div className="text-[24px] font-semibold tracking-tight tabular-nums text-slate-900 leading-tight">
                {formatNumber(totalPrice)}{" "}
                <span className="text-[13px] font-normal text-slate-500">DH</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200/80 pt-2 text-[11px] text-slate-500 tabular-nums">
            <span>Brut {currentWeight.toFixed(3)} kg</span>
            <span>Tare {tare.toFixed(3)} kg</span>
            <span>{formatNumber(unitPrice)} DH/kg</span>
          </div>
        </div>

        {/* Manual input + quick controls */}
        <div className="space-y-2">
          <div className="flex items-end gap-1.5">
            {!isConnected && (
              <div className="flex-1">
                <NumberInput
                  size="sm"
                  radius="sm"
                  label="Poids brut (kg)"
                  value={currentWeight}
                  onChange={(val) => setCurrentWeight(Math.max(0, Number(val) || 0))}
                  decimalScale={3}
                  step={0.05}
                  min={0}
                  styles={{
                    label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 },
                    input: { height: 34, fontSize: 13, fontWeight: 500, fontVariantNumeric: "tabular-nums" },
                  }}
                />
              </div>
            )}
            <button
              type="button"
              onClick={handleZero}
              className="h-[34px] rounded-md border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Zéro
            </button>
            <button
              type="button"
              onClick={handleTare}
              className="h-[34px] rounded-md border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap tabular-nums"
            >
              Tare ({tare.toFixed(3)})
            </button>
          </div>

          {!isConnected && (
            <div className="flex items-center gap-1.5">
              {[100, 250, 500, 1000, 2000].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleAddWeight(g)}
                  className="h-7 flex-1 rounded-md border border-slate-200 bg-white text-[12px] font-medium text-slate-600 tabular-nums transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  +{g >= 1000 ? `${g / 1000} kg` : `${g} g`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedProduct || netWeight <= 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-4 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 tabular-nums"
          >
            <Check size={14} />
            Ajouter · {netWeight.toFixed(3)} kg
          </button>
        </div>
      </div>
    </Modal>
  );
}
