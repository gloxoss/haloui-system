"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Divider,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  Copy,
  Printer,
  Search,
  ZoomIn,
} from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { generateBarcodeSvgAction } from "@/app/actions";
import { ETIQUETTES_FORMATS_PRESETS } from "@/lib/constants";
import {
  type BarcodeSymbology,
  type LabelConfig,
  type LabelDimensionPreset,
  type LabelItemToPrint,
} from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export interface EtiquetteProductItem {
  produit_id: number;
  ref: string;
  designation: string;
  code_barre: string;
  prix_ht: number;
  prix_ttc: number;
  tva_rate: number;
  unite: string;
  categorie: string;
  emplacement_code?: string;
  stock_actuel: number;
}

interface EtiquettesManagerProps {
  initialProducts: EtiquetteProductItem[];
  branches: Array<{ id: number; name: string }>;
  companyName: string;
  currentBranchId: number;
}

export function EtiquettesManager({
  initialProducts,
  companyName,
}: EtiquettesManagerProps) {
  const [products] = useState<EtiquetteProductItem[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [quantities, setQuantities] = useState<Record<number, number>>({});

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    ETIQUETTES_FORMATS_PRESETS[0]?.id || "zebra_50x30",
  );
  const [symbology, setSymbology] = useState<BarcodeSymbology>("code128");

  const [labelConfig, setLabelConfig] = useState<LabelConfig>({
    presetId: ETIQUETTES_FORMATS_PRESETS[0]?.id || "zebra_50x30",
    symbology: "code128",
    afficherNomEntreprise: true,
    afficherNomProduit: true,
    afficherPrixTTC: true,
    afficherPrixHT: false,
    afficherReference: true,
    afficherCodeBarreChiffre: true,
    afficherEmplacement: true,
    afficherDateOuLot: false,
    taillePrix: "grand",
  });

  const [previewSvg, setPreviewSvg] = useState<string>("");
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<string>("150");

  const currentPreset = useMemo<LabelDimensionPreset>(() => {
    return (
      ETIQUETTES_FORMATS_PRESETS.find((p) => p.id === selectedPresetId) ||
      ETIQUETTES_FORMATS_PRESETS[0]
    );
  }, [selectedPresetId]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.categorie) set.add(p.categorie);
    });
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.ref.toLowerCase().includes(q) ||
        p.designation.toLowerCase().includes(q) ||
        (p.code_barre && p.code_barre.toLowerCase().includes(q));

      const matchCategory =
        selectedCategory === "all" || !selectedCategory || p.categorie === selectedCategory;

      return matchSearch && matchCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  useEffect(() => {
    const initialQty: Record<number, number> = {};
    initialProducts.forEach((p) => {
      initialQty[p.produit_id] = 1;
    });
    setQuantities(initialQty);
  }, [initialProducts]);

  const previewProduct = useMemo(() => {
    if (selectedIds.size > 0) {
      const firstSelectedId = Array.from(selectedIds)[0];
      return products.find((p) => p.produit_id === firstSelectedId) || products[0];
    }
    return filteredProducts[0] || products[0];
  }, [selectedIds, products, filteredProducts]);

  useEffect(() => {
    if (!previewProduct) return;

    let active = true;
    setIsLoadingPreview(true);

    const rawCode =
      symbology === "ean13"
        ? previewProduct.code_barre && previewProduct.code_barre.replace(/\D/g, "").length >= 12
          ? previewProduct.code_barre.replace(/\D/g, "")
          : `200${String(previewProduct.produit_id).padStart(9, "0")}`
        : previewProduct.code_barre || previewProduct.ref || `PROD-${previewProduct.produit_id}`;

    generateBarcodeSvgAction(symbology, rawCode, {
      width: currentPreset.largeurMm > 60 ? 220 : 160,
      height: symbology === "qrcode" ? (currentPreset.hauteurMm > 35 ? 70 : 50) : 45,
      includeText: labelConfig.afficherCodeBarreChiffre,
    })
      .then((res) => {
        if (active && res.success) {
          setPreviewSvg(res.svg);
        }
      })
      .finally(() => {
        if (active) setIsLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [previewProduct, symbology, currentPreset, labelConfig.afficherCodeBarreChiffre]);

  const handleToggleProduct = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(filteredProducts.map((p) => p.produit_id)));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleSelectInStock = () => {
    setSelectedIds(
      new Set(filteredProducts.filter((p) => p.stock_actuel > 0).map((p) => p.produit_id)),
    );
  };

  const handleApplyStockQuantities = () => {
    setQuantities((prev) => {
      const next = { ...prev };
      products.forEach((p) => {
        if (selectedIds.has(p.produit_id)) {
          next[p.produit_id] = Math.max(1, Math.round(p.stock_actuel || 1));
        }
      });
      return next;
    });
  };

  const handleSetAllQuantities = (qty: number) => {
    setQuantities((prev) => {
      const next = { ...prev };
      products.forEach((p) => {
        if (selectedIds.has(p.produit_id)) {
          next[p.produit_id] = qty;
        }
      });
      return next;
    });
  };

  const totalLabelsToPrint = useMemo(() => {
    let count = 0;
    selectedIds.forEach((id) => {
      count += quantities[id] || 1;
    });
    return count;
  }, [selectedIds, quantities]);

  const handlePrint = () => {
    if (selectedIds.size === 0) return;

    const itemsToPrint: LabelItemToPrint[] = [];
    selectedIds.forEach((id) => {
      const prod = products.find((p) => p.produit_id === id);
      if (prod) {
        itemsToPrint.push({
          produit_id: prod.produit_id,
          ref: prod.ref,
          designation: prod.designation,
          code_barre: prod.code_barre || prod.ref,
          prix_ht: prod.prix_ht,
          prix_ttc: prod.prix_ttc,
          tva_rate: prod.tva_rate,
          unite: prod.unite || "U",
          emplacement_code: prod.emplacement_code,
          exemplaires: quantities[id] || 1,
        });
      }
    });

    const printPayload = {
      preset: currentPreset,
      config: { ...labelConfig, symbology },
      companyName,
      items: itemsToPrint,
      createdAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem("haloui_etiquettes_print_job", JSON.stringify(printPayload));
    } catch (e) {
      console.error("Failed to set localStorage print payload", e);
    }

    window.open("/print/etiquettes", "_blank");
  };

  const allFilteredSelected =
    filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.has(p.produit_id));
  const someFilteredSelected =
    filteredProducts.some((p) => selectedIds.has(p.produit_id)) && !allFilteredSelected;

  return (
    <div className="space-y-5">
      <PageHeading
        title="Étiquettes & Codes-Barres"
        description="Génération d'étiquettes de prix et codes-barres pour imprimantes thermiques (Zebra, Brother, Dymo) et planches adhésives A4."
        actions={
          <Button
            size="sm"
            radius="md"
            leftSection={<Printer size={15} />}
            color="dark"
            disabled={selectedIds.size === 0}
            onClick={handlePrint}
          >
            Imprimer{totalLabelsToPrint > 0 ? ` (${totalLabelsToPrint})` : ""}
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Left: Catalog selection table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-8">
          <div className="space-y-3 border-b border-slate-200 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Articles du catalogue{" "}
                <span className="font-normal text-slate-500 tabular-nums">
                  ({filteredProducts.length})
                </span>
              </h2>
              <span className="text-[11.5px] text-slate-600 tabular-nums">
                <strong className="font-semibold text-slate-900">{selectedIds.size}</strong>{" "}
                sélectionné{selectedIds.size > 1 ? "s" : ""} ·{" "}
                <strong className="font-semibold text-slate-900">{totalLabelsToPrint}</strong>{" "}
                étiquette{totalLabelsToPrint > 1 ? "s" : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <TextInput
                placeholder="Rechercher réf., désignation, code-barre..."
                leftSection={<Search size={14} className="text-slate-400" />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.currentTarget.value)}
                radius="md"
                size="xs"
              />
              <Select
                placeholder="Catégorie"
                data={[
                  { value: "all", label: "Toutes les catégories" },
                  ...categories.map((c) => ({ value: c, label: c })),
                ]}
                value={selectedCategory}
                onChange={(v) => setSelectedCategory(v || "all")}
                radius="md"
                size="xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  Tout cocher
                </button>
                <button
                  type="button"
                  onClick={handleSelectInStock}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  En stock
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  disabled={selectedIds.size === 0}
                  className="rounded-md px-2 py-1 text-[11.5px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40"
                >
                  Effacer
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Tooltip label="Ajuster les exemplaires selon le stock disponible">
                  <button
                    type="button"
                    onClick={handleApplyStockQuantities}
                    disabled={selectedIds.size === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Copy size={12} />
                    Qté stock
                  </button>
                </Tooltip>
                <button
                  type="button"
                  onClick={() => handleSetAllQuantities(1)}
                  disabled={selectedIds.size === 0}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  1 / art.
                </button>
              </div>
            </div>
          </div>

          <div className="max-h-[560px] overflow-auto">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead className="sticky top-0 z-10 bg-slate-50/95 text-[11px] font-medium text-slate-500 backdrop-blur">
                <tr className="border-b border-slate-200">
                  <th className="w-9 px-3 py-2.5">
                    <Checkbox
                      size="xs"
                      radius="xs"
                      color="dark"
                      styles={{ input: { borderColor: "#94a3b8" } }}
                      checked={allFilteredSelected}
                      indeterminate={someFilteredSelected}
                      onChange={(e) => {
                        if (e.currentTarget.checked) handleSelectAll();
                        else handleDeselectAll();
                      }}
                    />
                  </th>
                  <th className="px-2.5 py-2.5">Article</th>
                  <th className="hidden whitespace-nowrap px-2.5 py-2.5 sm:table-cell">Code-barres</th>
                  <th className="whitespace-nowrap px-2.5 py-2.5 text-right">Prix TTC</th>
                  <th className="whitespace-nowrap px-2.5 py-2.5 text-right">Stock</th>
                  <th className="w-[68px] whitespace-nowrap px-3 py-2.5 text-center">Qté</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[12.5px] text-slate-500">
                      Aucun article ne correspond à votre recherche.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((prod) => {
                    const isSelected = selectedIds.has(prod.produit_id);
                    const isPreview = previewProduct?.produit_id === prod.produit_id;

                    return (
                      <tr
                        key={prod.produit_id}
                        className={
                          isSelected
                            ? "bg-slate-50"
                            : isPreview
                            ? "bg-slate-50/50"
                            : "hover:bg-slate-50/60"
                        }
                      >
                        <td className="px-3 py-2.5">
                          <Checkbox
                            size="xs"
                            radius="xs"
                            color="dark"
                            styles={{ input: { borderColor: "#94a3b8" } }}
                            checked={isSelected}
                            onChange={() => handleToggleProduct(prod.produit_id)}
                          />
                        </td>

                        <td className="max-w-[260px] px-2.5 py-2.5">
                          <div className="truncate font-medium text-slate-900">
                            {prod.designation}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-500 tabular-nums">
                            {prod.ref}
                            {prod.categorie ? ` · ${prod.categorie}` : ""}
                            {prod.emplacement_code ? ` · ${prod.emplacement_code}` : ""}
                          </div>
                        </td>

                        <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-[11px] sm:table-cell">
                          {prod.code_barre ? (
                            <span className="font-mono text-slate-700">{prod.code_barre}</span>
                          ) : (
                            <span className="text-slate-400">Auto (réf.)</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium text-slate-900 tabular-nums">
                          {formatNumber(prod.prix_ttc)} DH
                        </td>

                        <td
                          className={`whitespace-nowrap px-2.5 py-2.5 text-right text-[11.5px] font-medium tabular-nums ${
                            prod.stock_actuel > 0 ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {prod.stock_actuel} {prod.unite || "U"}
                        </td>

                        <td className="px-3 py-2">
                          <NumberInput
                            min={1}
                            max={500}
                            size="xs"
                            radius="md"
                            hideControls={!isSelected}
                            value={quantities[prod.produit_id] || 1}
                            onChange={(val) => {
                              const num = typeof val === "number" ? val : parseInt(String(val)) || 1;
                              setQuantities((prev) => ({
                                ...prev,
                                [prod.produit_id]: Math.max(1, num),
                              }));
                            }}
                            disabled={!isSelected}
                            styles={{ input: { textAlign: "center", width: 52, paddingInline: 4 } }}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Format & live preview */}
        <div className="space-y-4 xl:col-span-4">
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-[13.5px] font-semibold text-slate-900">
              Format & gabarit
            </h2>

            <Select
              label="Support d'étiquette"
              data={ETIQUETTES_FORMATS_PRESETS.map((preset) => ({
                value: preset.id,
                label: `${preset.imprimanteCible} : ${preset.nom}`,
              }))}
              value={selectedPresetId}
              onChange={(val) => {
                if (val) {
                  setSelectedPresetId(val);
                  setLabelConfig((prev) => ({ ...prev, presetId: val }));
                }
              }}
              radius="md"
              size="xs"
            />

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11.5px]">
              <span className="font-medium text-slate-900 tabular-nums">
                {currentPreset.largeurMm} × {currentPreset.hauteurMm} mm
              </span>
              <span className="text-slate-600">
                {currentPreset.typeSupport === "thermique_rouleau"
                  ? "Rouleau thermique continu"
                  : `Planche A4 (${currentPreset.colonnes}×${currentPreset.lignes})`}
              </span>
            </div>

            <Divider color="gray.2" />

            <div>
              <div className="mb-1.5 text-[11.5px] font-medium text-slate-700">
                Type de code
              </div>
              <SegmentedControl
                fullWidth
                size="xs"
                radius="md"
                value={symbology}
                onChange={(val) => {
                  const sym = val as BarcodeSymbology;
                  setSymbology(sym);
                  setLabelConfig((prev) => ({ ...prev, symbology: sym }));
                }}
                data={[
                  { label: "Code 128", value: "code128" },
                  { label: "EAN-13", value: "ean13" },
                  { label: "QR Code", value: "qrcode" },
                ]}
              />
            </div>

            <div>
              <div className="mb-2 text-[11.5px] font-medium text-slate-700">
                Éléments imprimés
              </div>
              <SimpleGrid cols={2} spacing="xs">
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Nom société"
                  checked={labelConfig.afficherNomEntreprise}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherNomEntreprise: e.currentTarget.checked,
                    }))
                  }
                />
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Désignation"
                  checked={labelConfig.afficherNomProduit}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherNomProduit: e.currentTarget.checked,
                    }))
                  }
                />
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Prix TTC"
                  checked={labelConfig.afficherPrixTTC}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherPrixTTC: e.currentTarget.checked,
                    }))
                  }
                />
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Prix HT"
                  checked={labelConfig.afficherPrixHT}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherPrixHT: e.currentTarget.checked,
                    }))
                  }
                />
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Référence"
                  checked={labelConfig.afficherReference}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherReference: e.currentTarget.checked,
                    }))
                  }
                />
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Code numérique"
                  checked={labelConfig.afficherCodeBarreChiffre}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherCodeBarreChiffre: e.currentTarget.checked,
                    }))
                  }
                />
                <Checkbox
                  size="xs"
                  radius="xs"
                  color="dark"
                  label="Emplacement WMS"
                  checked={labelConfig.afficherEmplacement}
                  onChange={(e) =>
                    setLabelConfig((prev) => ({
                      ...prev,
                      afficherEmplacement: e.currentTarget.checked,
                    }))
                  }
                />
              </SimpleGrid>
            </div>

            <div>
              <div className="mb-1.5 text-[11.5px] font-medium text-slate-700">
                Taille du prix
              </div>
              <SegmentedControl
                fullWidth
                size="xs"
                radius="md"
                value={labelConfig.taillePrix}
                onChange={(val) =>
                  setLabelConfig((prev) => ({
                    ...prev,
                    taillePrix: val as LabelConfig["taillePrix"],
                  }))
                }
                data={[
                  { label: "Normal", value: "normal" },
                  { label: "Grand", value: "grand" },
                  { label: "Très grand", value: "tres_grand" },
                ]}
              />
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Aperçu en direct
              </h2>
              <div className="flex items-center gap-1.5">
                <ZoomIn size={13} className="text-slate-400" />
                <SegmentedControl
                  size="xs"
                  radius="md"
                  value={previewZoom}
                  onChange={setPreviewZoom}
                  data={[
                    { label: "100%", value: "100" },
                    { label: "150%", value: "150" },
                    { label: "200%", value: "200" },
                  ]}
                />
              </div>
            </div>

            <div className="truncate text-[11.5px] text-slate-500">
              Article :{" "}
              <span className="font-medium text-slate-800">
                {previewProduct?.designation || "Aucun"}
              </span>
            </div>

            <div
              className="flex min-h-[240px] items-center justify-center overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-6"
              style={{
                backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
                backgroundSize: "16px 16px",
              }}
            >
              {previewProduct ? (
                <div
                  style={{
                    transform: `scale(${parseInt(previewZoom) / 100})`,
                    transformOrigin: "center center",
                    transition: "transform 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      width: `${currentPreset.largeurMm * 3.78}px`,
                      height: `${currentPreset.hauteurMm * 3.78}px`,
                      minWidth: "160px",
                      minHeight: "100px",
                      backgroundColor: "#ffffff",
                      border: "1px solid #0f172a",
                      borderRadius: "2px",
                      padding: "8px 10px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      overflow: "hidden",
                      color: "#0f172a",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderBottom: labelConfig.afficherNomEntreprise ? "1px solid #cbd5e1" : "none",
                        paddingBottom: "2px",
                      }}
                    >
                      {labelConfig.afficherNomEntreprise && (
                        <span
                          style={{
                            fontSize: "7.5px",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            maxWidth: "60%",
                          }}
                        >
                          {companyName}
                        </span>
                      )}
                      {labelConfig.afficherReference && (
                        <span
                          style={{
                            fontSize: "7.5px",
                            fontFamily: "monospace",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            marginLeft: "auto",
                          }}
                        >
                          {previewProduct.ref}
                        </span>
                      )}
                    </div>

                    {labelConfig.afficherNomProduit && (
                      <div
                        style={{
                          fontSize: "10.5px",
                          fontWeight: 600,
                          lineHeight: 1.15,
                          margin: "3px 0",
                          overflow: "hidden",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {previewProduct.designation}
                      </div>
                    )}

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "2px 0",
                        flex: 1,
                      }}
                    >
                      {isLoadingPreview ? (
                        <Text size="xs" c="dimmed">
                          Génération...
                        </Text>
                      ) : previewSvg ? (
                        <div
                          dangerouslySetInnerHTML={{ __html: previewSvg }}
                          style={{
                            maxWidth: "100%",
                            maxHeight: "100%",
                            display: "flex",
                            justifyContent: "center",
                          }}
                        />
                      ) : (
                        <Text size="xs" c="red">
                          Erreur rendu code
                        </Text>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-end",
                        borderTop: "1px solid #cbd5e1",
                        paddingTop: "3px",
                        marginTop: "2px",
                      }}
                    >
                      <div>
                        {labelConfig.afficherEmplacement && previewProduct.emplacement_code && (
                          <span style={{ fontSize: "8px", fontWeight: 500, color: "#475569" }}>
                            {previewProduct.emplacement_code}
                          </span>
                        )}
                        {labelConfig.afficherPrixHT && (
                          <div style={{ fontSize: "8px", color: "#64748b" }}>
                            HT {formatNumber(previewProduct.prix_ht)} DH
                          </div>
                        )}
                      </div>

                      {labelConfig.afficherPrixTTC && (
                        <div style={{ textAlign: "right" }}>
                          <div
                            style={{
                              fontSize:
                                labelConfig.taillePrix === "tres_grand"
                                  ? "17px"
                                  : labelConfig.taillePrix === "grand"
                                  ? "13.5px"
                                  : "11px",
                              fontWeight: 700,
                              lineHeight: 1,
                              color: "#0f172a",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {formatNumber(previewProduct.prix_ttc)}{" "}
                            <span style={{ fontSize: "8.5px", fontWeight: 500 }}>DH</span>
                          </div>
                          <span style={{ fontSize: "7px", color: "#64748b" }}>TTC</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <Text size="xs" c="dimmed">
                  Sélectionnez un produit pour afficher l&apos;aperçu.
                </Text>
              )}
            </div>

            <Button
              fullWidth
              size="sm"
              radius="md"
              color="dark"
              leftSection={<Printer size={15} />}
              disabled={selectedIds.size === 0}
              onClick={handlePrint}
            >
              Imprimer les étiquettes ({totalLabelsToPrint})
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
