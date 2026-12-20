"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, Check, Coins, LayoutGrid, List, Package, Plus, RefreshCw, Search, UserPlus } from "lucide-react";

import {
  convertDocumentAction,
  getExchangeRateForCurrencyAction,
  quickCreateEntityAction,
  saveDocumentAction,
  updateDocumentStatusAction,
} from "@/app/actions";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { AppDateInput } from "@/components/ui/app-date-input";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_PRODUCT_UNITS,
  DEFAULT_TVA_RATE,
  DEVISES_STANDARDS,
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPE_COMPACT_LABELS,
  DOCUMENT_TYPE_LABELS,
} from "@/lib/constants";
import { getCurrencySymbol } from "@/lib/exchange-rates";
import { computeDocumentTotals } from "@/lib/totals";
import { type DocumentLineInput, type PartyType } from "@/lib/types";
import { useTranslation } from "@/lib/i18n";
import { cn, formatCurrency, formatDateLong, toInputDate } from "@/lib/utils";

type LookupItem = {
  id: number;
  name?: string;
  designation?: string;
  ref?: string;
  unite?: string;
  prix_ht?: number;
  tva_rate?: number;
};

type DocumentKind = "devis" | "facture" | "bl" | "bs" | "bc";
type WizardStep = 1 | 2 | 3;

const EMPTY_LINE = (): DocumentLineInput => ({
  designation: "",
  quantite: 1,
  unite: "u",
  prix_unitaire_ht: 0,
  tva_rate: DEFAULT_TVA_RATE,
  remise: 0,
  total_ht: 0,
  produit_id: null,
});

export function DocumentForm({
  slug,
  type,
  document,
  branches,
  clients,
  fournisseurs,
  products,
  unitOptions,
  multiBranchesEnabled = true,
  tvaEnabled = true,
}: {
  slug: string;
  type: DocumentKind;
  document: Record<string, any> | null;
  branches: LookupItem[];
  clients: LookupItem[];
  fournisseurs: LookupItem[];
  products: LookupItem[];
  unitOptions?: string[];
  multiBranchesEnabled?: boolean;
  tvaEnabled?: boolean;
}) {
  const { t, locale, isRtl } = useTranslation();
  const initialLines = document?.lines?.length ? document.lines : [EMPTY_LINE()];
  const isWizard = !document;
  const locked = Boolean(document && document.status !== "brouillon");
  const partyOptions = type === "bc" ? fournisseurs : clients;
  const partyType: PartyType = type === "bc" ? "fournisseurs" : "clients";
  const partyLabel =
    type === "bc"
      ? (locale === "ar" ? "الفورنيسور (المورد)" : "Fournisseur")
      : (locale === "ar" ? "الكليان (الزبون)" : "Client");
  const wizardSteps = getWizardSteps(type, locale);

  const availableUnits = useMemo(() => {
    const base = unitOptions && unitOptions.length > 0 ? unitOptions : DEFAULT_PRODUCT_UNITS;
    const extra = new Set<string>();
    products.forEach((p) => {
      if (p.unite) extra.add(p.unite);
    });
    base.forEach((u) => extra.add(u));
    return Array.from(extra);
  }, [unitOptions, products]);

  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [date, setDate] = useState(toInputDate(document?.date));
  const [notes, setNotes] = useState(document?.notes ?? "");
  const [devise, setDevise] = useState<string>(document?.devise || "MAD");
  const [tauxChange, setTauxChange] = useState<number>(Number(document?.taux_change) || 1.0);
  const [isFetchingRate, setIsFetchingRate] = useState<boolean>(false);
  const [advanceValue, setAdvanceValue] = useState<number>(Number(document?.avance ?? 0));

  const handleDeviseChange = async (newDevise: string) => {
    setDevise(newDevise);
    if (newDevise === "MAD") {
      setTauxChange(1.0);
      return;
    }
    setIsFetchingRate(true);
    try {
      const res = await getExchangeRateForCurrencyAction(newDevise);
      if (res?.rate && res.rate > 0) {
        setTauxChange(res.rate);
      }
    } catch (err) {
      console.error("Erreur récupération taux devise:", err);
    } finally {
      setIsFetchingRate(false);
    }
  };
  const [branchId, setBranchId] = useState(stringValue(document?.branch_id) || (branches[0] ? String(branches[0].id) : ""));
  const [sourceBranchId, setSourceBranchId] = useState(stringValue(document?.source_branch_id));
  const [destinationBranchId, setDestinationBranchId] = useState(stringValue(document?.destination_branch_id));
  const [clientId, setClientId] = useState(stringValue(document?.client_id));
  const [fournisseurId, setFournisseurId] = useState(stringValue(document?.fournisseur_id));
  const [partyItems, setPartyItems] = useState<LookupItem[]>(partyOptions);
  const [lines, setLines] = useState<DocumentLineInput[]>(initialLines);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [catalogView, setCatalogView] = useState<"grid" | "list">("grid");
  const [productSearch, setProductSearch] = useState("");
  const [productQuantities, setProductQuantities] = useState<Record<number, string>>({});
  const [catalogTargetLineIndex, setCatalogTargetLineIndex] = useState<number | null>(null);
  const [partySheetOpen, setPartySheetOpen] = useState(false);
  const [partyDraft, setPartyDraft] = useState({
    name: "",
    phone: "",
    address: "",
    ice: "",
    email: "",
    notes: "",
  });
  const [partyCreateError, setPartyCreateError] = useState("");
  const [isCreatingParty, setIsCreatingParty] = useState(false);

  const computed = computeDocumentTotals(
    lines.map((line) => ({
      designation: line.designation,
      quantite: Number(line.quantite) || 0,
      unite: line.unite || "u",
      prix_unitaire_ht: Number(line.prix_unitaire_ht) || 0,
      tva_rate: DEFAULT_TVA_RATE,
      remise: Number(line.remise) || 0,
      produit_id: line.produit_id ?? null,
    })),
  );
  const reste = Math.max(computed.totals.total_ttc - advanceValue, 0);
  const selectedBranch = branches.find((branch) => String(branch.id) === branchId);
  const selectedSourceBranch = branches.find((branch) => String(branch.id) === sourceBranchId);
  const selectedDestinationBranch = branches.find((branch) => String(branch.id) === destinationBranchId);
  const selectedParty = partyItems.find((party) =>
    String(party.id) === (type === "bc" ? fournisseurId : clientId),
  );
  const compactTypeLabel = DOCUMENT_TYPE_COMPACT_LABELS[type];
  const isPricingDocument = type !== "bs";
  const filteredProducts = products.filter((product) => {
    const haystack = `${product.ref ?? ""} ${product.designation ?? product.name ?? ""}`.toLowerCase();
    return haystack.includes(productSearch.trim().toLowerCase());
  });
  const stepOneReady =
    type === "bs"
      ? Boolean(sourceBranchId && destinationBranchId && sourceBranchId !== destinationBranchId)
      : Boolean(branchId && (type === "bc" ? fournisseurId : clientId));
  const hasFilledLine = lines.some(
    (line) => line.designation.trim().length > 0 && Number(line.quantite) > 0,
  );
  const stepHelp = document
    ? "Vérifiez, corrigez puis imprimez ce document."
    : currentStep === 1
      ? "Choisissez d'abord le magasin et la personne."
      : currentStep === 2
        ? "Ajoutez les articles et leurs quantités."
        : "Vérifiez puis enregistrez ce document.";

  const updateLine = (index: number, patch: Partial<DocumentLineInput>) => {
    setLines((current) =>
      current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)),
    );
  };

  const addLine = () => {
    setLines((current) => [...current, EMPTY_LINE()]);
  };

  const removeLine = (index: number) => {
    setLines((current) => (current.length === 1 ? current : current.filter((_, lineIndex) => lineIndex !== index)));
  };

  const goNext = () => {
    if (currentStep === 1 && stepOneReady) {
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2 && hasFilledLine) {
      setCurrentStep(3);
    }
  };

  const lineSnapshot = (line: DocumentLineInput) =>
    computeDocumentTotals([
      {
        designation: line.designation,
        quantite: Number(line.quantite) || 0,
        unite: line.unite || "u",
        prix_unitaire_ht: Number(line.prix_unitaire_ht) || 0,
        tva_rate: DEFAULT_TVA_RATE,
        remise: Number(line.remise) || 0,
        produit_id: line.produit_id ?? null,
      },
    ]).totals;

  const productLabelForLine = (line: DocumentLineInput) => {
    if (!line.produit_id) {
      return "Saisie libre";
    }

    const selected = products.find((item) => item.id === line.produit_id);
    if (!selected) {
      return line.designation || "Article";
    }

    return selected.ref ? `${selected.ref} - ${selected.designation ?? selected.name}` : (selected.designation ?? selected.name ?? "Article");
  };

  const setCatalogQuantity = (productId: number, nextValue: string) => {
    setProductQuantities((current) => ({ ...current, [productId]: nextValue }));
  };

  const adjustCatalogQuantity = (productId: number, delta: number) => {
    const currentValue = Number(productQuantities[productId] ?? 1) || 1;
    const nextValue = Math.max(1, currentValue + delta);
    setCatalogQuantity(productId, String(nextValue));
  };

  const openProductPicker = (lineIndex: number | null = null) => {
    setCatalogTargetLineIndex(lineIndex);
    setProductPickerOpen(true);
  };

  const closeProductPicker = () => {
    setProductPickerOpen(false);
    setCatalogTargetLineIndex(null);
    setProductSearch("");
  };

  const addProductFromCatalog = (product: LookupItem, quantityRaw: string | number) => {
    const quantity = Math.max(0.01, Number(quantityRaw) || 1);
    const nextLine: DocumentLineInput = {
      designation: product.designation ?? product.name ?? "",
      quantite: quantity,
      unite: product.unite || "u",
      prix_unitaire_ht: Number(product.prix_ht ?? 0),
      tva_rate: DEFAULT_TVA_RATE,
      remise: 0,
      total_ht: 0,
      produit_id: product.id ?? null,
    };

    setLines((current) => {
      if (catalogTargetLineIndex !== null) {
        return current.map((line, index) => (index === catalogTargetLineIndex ? nextLine : line));
      }

      const existingIndex = current.findIndex((line) => line.produit_id === product.id);
      if (existingIndex >= 0) {
        return current.map((line, index) =>
          index === existingIndex
            ? { ...line, quantite: (Number(line.quantite) || 0) + quantity }
            : line,
        );
      }

      if (
        current.length === 1 &&
        !current[0].designation.trim() &&
        !current[0].produit_id
      ) {
        return [nextLine];
      }

      return [...current, nextLine];
    });

    setProductQuantities((current) => ({ ...current, [product.id]: "1" }));

    if (catalogTargetLineIndex !== null) {
      closeProductPicker();
    }
  };

  const updatePartyDraft = (field: keyof typeof partyDraft, value: string) => {
    setPartyDraft((current) => ({ ...current, [field]: value }));
  };

  const closePartySheet = () => {
    setPartySheetOpen(false);
    setPartyCreateError("");
    setPartyDraft({
      name: "",
      phone: "",
      address: "",
      ice: "",
      email: "",
      notes: "",
    });
  };

  const submitQuickParty = async () => {
    const trimmedName = partyDraft.name.trim();
    if (!trimmedName) {
      setPartyCreateError(`Ajoutez d'abord le nom du ${partyLabel.toLowerCase()}.`);
      return;
    }

    setPartyCreateError("");
    setIsCreatingParty(true);

    try {
      const created = await quickCreateEntityAction(partyType, {
        name: trimmedName,
        phone: partyDraft.phone.trim(),
        address: partyDraft.address.trim(),
        ice: partyDraft.ice.trim(),
        email: partyDraft.email.trim(),
        notes: partyDraft.notes.trim(),
      });

      const createdId = String(created.id);
      setPartyItems((current) =>
        current.some((item) => String(item.id) === createdId)
          ? current.map((item) => (String(item.id) === createdId ? created : item))
          : [...current, created],
      );
      if (type === "bc") {
        setFournisseurId(createdId);
      } else {
        setClientId(createdId);
      }
      closePartySheet();
    } catch {
      setPartyCreateError("Impossible d'enregistrer pour le moment. Reessayez.");
    } finally {
      setIsCreatingParty(false);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const legacyRenderPartyField = () => (
    <Field label={partyLabel}>
      <Select
        name={isWizard ? undefined : type === "bc" ? "fournisseur_id" : "client_id"}
        value={type === "bc" ? (fournisseurId || "none") : (clientId || "none")}
        disabled={locked}
        onValueChange={(value) => {
          const val = value === "none" ? "" : value;
          if (type === "bc") {
            setFournisseurId(val);
            return;
          }

          setClientId(val);
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Selectionner" />
        </SelectTrigger>
        <SelectContent>
            <SelectItem value="none">Selectionner</SelectItem>
          {partyOptions.map((party) => (
            <SelectItem key={party.id} value={String(party.id)}>
              {party.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );

  const renderPartyField = () => (
    <div className="grid gap-2">
      <Field label={partyLabel}>
        <Select
          key={`party-select-${partyType}-${partyItems.length}`}
          name={isWizard ? undefined : type === "bc" ? "fournisseur_id" : "client_id"}
          value={type === "bc" ? (fournisseurId || "none") : (clientId || "none")}
          disabled={locked}
          onValueChange={(value) => {
            if (!value) return;
            const val = value === "none" ? "" : value;
            if (type === "bc") {
              setFournisseurId(val);
              return;
            }

            setClientId(val);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selectionner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Selectionner</SelectItem>
            {partyItems.map((party) => (
              <SelectItem key={party.id} value={String(party.id)}>
                {party.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {!locked ? (
        <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
          <span className="text-[var(--muted)]">{partyLabel} introuvable ?</span>
          <button
            type="button"
            onClick={() => setPartySheetOpen(true)}
            className="haloui-action-link"
          >
            <UserPlus size={13} strokeWidth={1.7} />
            <span>Créer {type === "bc" ? "un fournisseur" : "un client"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );

  const renderCurrencySection = () => (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full sm:w-56">
          <Field label={locale === "ar" ? "العملة" : "Devise"}>
            <Select value={devise} onValueChange={handleDeviseChange} disabled={locked}>
              <SelectTrigger className="h-9 rounded-md">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEVISES_STANDARDS.map((d) => (
                  <SelectItem key={d.code} value={d.code}>
                    {d.code} · {d.nom} ({d.symbole})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        {devise !== "MAD" ? (
          <>
            <div className="w-full sm:w-48">
              <Field label={locale === "ar" ? `سعر الصرف (${devise})` : `Taux (1 ${devise} → MAD)`}>
                <div className="relative">
                  <Input
                    type="number"
                    step="0.0001"
                    value={tauxChange}
                    disabled={locked}
                    onChange={(e) => setTauxChange(Number(e.target.value) || 1)}
                    className="tabular-nums-lining pr-9 font-medium"
                  />
                  <button
                    type="button"
                    disabled={isFetchingRate || locked}
                    onClick={() => handleDeviseChange(devise)}
                    title="Réactualiser le cours"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] transition-colors hover:text-[var(--foreground)] disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={isFetchingRate ? "animate-spin" : ""} />
                  </button>
                </div>
              </Field>
            </div>

            <div className="flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] px-3 text-xs">
              <span className="text-[var(--muted)]">Contre-valeur :</span>
              <strong className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                {formatCurrency((tvaEnabled ? computed.totals.total_ttc : computed.totals.total_ht) * tauxChange)}
              </strong>
            </div>
          </>
        ) : (
          <span className="flex h-9 items-center gap-1.5 text-xs text-[var(--muted)]">
            <Coins size={14} strokeWidth={1.6} />
            {locale === "ar" ? "العملة الافتراضية: الدرهم المغربي" : "Devise de base : MAD"}
          </span>
        )}
      </div>
    </div>
  );

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const legacyRenderLineSection = () => (
    <Card className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-black">Articles</h3>
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Choisissez un article, puis ajustez la quantité et le prix si besoin.
          </p>
        </div>
        {!locked ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="secondary" onClick={() => setProductPickerOpen(true)}>
              Ajouter depuis le catalogue
            </Button>
            <Button type="button" variant="ghost" onClick={addLine}>
              Ligne libre
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 lg:hidden">
        {lines.map((line, index) => {
          const lineTotals = computeDocumentTotals([
            {
              designation: line.designation,
              quantite: Number(line.quantite) || 0,
              unite: line.unite || "u",
              prix_unitaire_ht: Number(line.prix_unitaire_ht) || 0,
              tva_rate: Number(line.tva_rate) || 0,
              remise: Number(line.remise) || 0,
              produit_id: line.produit_id ?? null,
            },
          ]).totals;

          return (
            <div key={`${index}-${line.produit_id ?? "mobile"}`} className="rounded-[20px] border p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Article {index + 1}</p>
                  <p className="text-xs text-[var(--muted)]">Version simple pour tablette et portable.</p>
                </div>
                {!locked ? (
                  <Button type="button" variant="ghost" onClick={() => removeLine(index)}>
                    Retirer
                  </Button>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Article">
                  <Select
                    disabled={locked}
                    value={String(line.produit_id || "none")}
                    onValueChange={(value) => {
                      const productId = value === "none" ? null : Number(value);
                      const selected = products.find((item) => item.id === productId);

                      updateLine(index, {
                        produit_id: productId,
                        designation: selected?.designation ?? line.designation,
                        unite: selected?.unite ?? line.unite,
                        prix_unitaire_ht: selected?.prix_ht ?? line.prix_unitaire_ht,
                        tva_rate: selected?.tva_rate ?? line.tva_rate,
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Saisie libre" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Saisie libre</SelectItem>
                      {products.map((item) => (
                        <SelectItem key={item.id} value={String(item.id)}>
                          {item.ref} - {item.designation}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Désignation" className="sm:col-span-2">
                  <Input
                    disabled={locked}
                    value={line.designation}
                    onChange={(event) => updateLine(index, { designation: event.target.value })}
                  />
                </Field>
                <Field label="Qté">
                  <Input
                    disabled={locked}
                    type="number"
                    step="0.01"
                    value={line.quantite}
                    onChange={(event) => updateLine(index, { quantite: Number(event.target.value) || 0 })}
                  />
                </Field>
                <Field label="Unité">
                  <Input
                    disabled={locked}
                    list="product-unit-suggestions"
                    value={line.unite}
                    onChange={(event) => updateLine(index, { unite: event.target.value })}
                  />
                </Field>
                {type === "bs" ? null : (
                  <>
                    <Field label={locale === "ar" ? "ثمن الوحدة (HT)" : "PU HT"}>
                      <Input
                        disabled={locked}
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={line.prix_unitaire_ht}
                        onChange={(event) =>
                          updateLine(index, { prix_unitaire_ht: Number(event.target.value) || 0 })
                        }
                      />
                    </Field>
                    {tvaEnabled && (
                      <Field label={locale === "ar" ? "الضريبة TVA (%)" : "TVA (%)"}>
                        <Input
                          disabled={locked}
                          type="number"
                          step="0.01"
                          placeholder="0"
                          value={line.tva_rate}
                          onChange={(event) =>
                            updateLine(index, { tva_rate: Number(event.target.value) || 0 })
                          }
                        />
                      </Field>
                    )}
                    <Field label={locale === "ar" ? "تخفيض Remise (MAD)" : "Remise (MAD)"}>
                      <Input
                        disabled={locked}
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={line.remise}
                        onChange={(event) =>
                          updateLine(index, { remise: Number(event.target.value) || 0 })
                        }
                      />
                    </Field>
                  </>
                )}
              </div>

              <div className="mt-3 rounded-xl border bg-[var(--background-alt)] px-3 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  {type === "bs" ? "Résumé" : "Total HT"}
                </p>
                <p className="mt-1 text-sm font-bold">
                  {type === "bs"
                    ? `${Number(line.quantite) || 0} ${line.unite || "u"}`
                    : formatCurrency(lineTotals.total_ttc)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <table className="min-w-[980px] text-[13px]">
          <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th className="pb-2.5">Article</th>
              <th className="pb-2.5">Désignation</th>
              <th className="pb-2.5">Qté</th>
              <th className="pb-2.5">Unité</th>
              {type === "bs" ? null : (
                <>
                  <th className="pb-2.5">{locale === "ar" ? "ثمن الوحدة" : "PU HT"}</th>
                  {tvaEnabled && <th className="pb-2.5">{locale === "ar" ? "الضريبة %" : "TVA (%)"}</th>}
                  <th className="pb-2.5">{locale === "ar" ? "تخفيض" : "Remise"}</th>
                  <th className="pb-2.5">{locale === "ar" ? "المجموع" : "Total HT"}</th>
                </>
              )}
              {type === "bs" ? <th className="pb-2.5">Résumé</th> : null}
              <th className="pb-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => {
              const lineTotals = computeDocumentTotals([
                {
                  designation: line.designation,
                  quantite: Number(line.quantite) || 0,
                  unite: line.unite || "u",
                  prix_unitaire_ht: Number(line.prix_unitaire_ht) || 0,
                  tva_rate: Number(line.tva_rate) || 0,
                  remise: Number(line.remise) || 0,
                  produit_id: line.produit_id ?? null,
                },
              ]).totals;

              return (
                <tr key={`${index}-${line.produit_id ?? "desktop"}`} className="border-t align-top">
                  <td className="py-2.5 pr-2.5">
                    <Select
                      disabled={locked}
                      value={String(line.produit_id || "none")}
                      onValueChange={(value) => {
                        const productId = value === "none" ? null : Number(value);
                        const selected = products.find((item) => item.id === productId);

                        updateLine(index, {
                          produit_id: productId,
                          designation: selected?.designation ?? line.designation,
                          unite: selected?.unite ?? line.unite,
                          prix_unitaire_ht: selected?.prix_ht ?? line.prix_unitaire_ht,
                          tva_rate: selected?.tva_rate ?? line.tva_rate,
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Saisie libre" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Saisie libre</SelectItem>
                        {products.map((item) => (
                          <SelectItem key={item.id} value={String(item.id)}>
                            {item.ref} - {item.designation}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="py-2.5 pr-2.5">
                    <Input
                      disabled={locked}
                      value={line.designation}
                      onChange={(event) => updateLine(index, { designation: event.target.value })}
                    />
                  </td>
                  <td className="py-2.5 pr-2.5">
                    <Input
                      disabled={locked}
                      type="number"
                      step="0.01"
                      value={line.quantite}
                      onChange={(event) => updateLine(index, { quantite: Number(event.target.value) || 0 })}
                    />
                  </td>
                  <td className="py-2.5 pr-2.5">
                    <Input
                      disabled={locked}
                      list="product-unit-suggestions"
                      value={line.unite}
                      onChange={(event) => updateLine(index, { unite: event.target.value })}
                    />
                  </td>
                  {type === "bs" ? null : (
                    <>
                      <td className="py-2.5 pr-2.5">
                        <Input
                          disabled={locked}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={line.prix_unitaire_ht}
                          onChange={(event) =>
                            updateLine(index, { prix_unitaire_ht: Number(event.target.value) || 0 })
                          }
                        />
                      </td>
                      {tvaEnabled && (
                        <td className="py-2.5 pr-2.5">
                          <Input
                            disabled={locked}
                            type="number"
                            step="0.01"
                            placeholder="0"
                            value={line.tva_rate}
                            onChange={(event) => updateLine(index, { tva_rate: Number(event.target.value) || 0 })}
                          />
                        </td>
                      )}
                      <td className="py-2.5 pr-2.5">
                        <Input
                          disabled={locked}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={line.remise}
                          onChange={(event) => updateLine(index, { remise: Number(event.target.value) || 0 })}
                        />
                      </td>
                      <td className="py-2.5 pr-2.5 font-semibold">{formatCurrency(lineTotals.total_ht)}</td>
                    </>
                  )}
                  {type === "bs" ? (
                    <td className="py-2.5 pr-2.5 font-semibold">
                      {Number(line.quantite) || 0} {line.unite || "u"}
                    </td>
                  ) : null}
                  <td className="py-2.5">
                    {!locked ? (
                      <Button type="button" variant="ghost" onClick={() => removeLine(index)}>
                        Retirer
                      </Button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const renderLineSection = () => (
    <Card className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Articles</h3>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {type === "bs"
              ? "Choisissez les articles et quantités."
              : "Ajoutez depuis le catalogue puis ajustez quantité et prix."}
          </p>
        </div>
        {!locked ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="secondary" onClick={() => openProductPicker()}>
              Ajouter un article
            </Button>
            <Button type="button" variant="ghost" onClick={addLine}>
              Ligne libre
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 lg:hidden">
        {lines.map((line, index) => {
          const lineTotals = lineSnapshot(line);

          return (
            <div key={`${index}-${line.produit_id ?? "mobile-new"}`} className="rounded-[20px] border p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Article {index + 1}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {line.produit_id ? productLabelForLine(line) : "Saisie libre ou catalogue."}
                  </p>
                </div>
                {!locked ? (
                  <Button type="button" variant="ghost" onClick={() => removeLine(index)}>
                    Retirer
                  </Button>
                ) : null}
              </div>

              {!locked ? (
                <Button type="button" variant="secondary" className="mb-3 w-full" onClick={() => openProductPicker(index)}>
                  {line.produit_id ? "Changer depuis le catalogue" : "Choisir dans le catalogue"}
                </Button>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Libelle" className="sm:col-span-2">
                  <Input
                    disabled={locked}
                    value={line.designation}
                    onChange={(event) => updateLine(index, { designation: event.target.value })}
                  />
                </Field>
                <Field label="Quantite">
                  <Input
                    disabled={locked}
                    type="number"
                    step="0.01"
                    value={line.quantite}
                    onChange={(event) => updateLine(index, { quantite: Number(event.target.value) || 0 })}
                  />
                </Field>
                {type === "bs" ? (
                  <Field label="Unite">
                    <Input
                      disabled={locked}
                      list="product-unit-suggestions"
                      value={line.unite}
                      onChange={(event) => updateLine(index, { unite: event.target.value })}
                    />
                  </Field>
                ) : (
                  <Field label="PU">
                    <Input
                      disabled={locked}
                      type="number"
                      step="0.01"
                      value={line.prix_unitaire_ht}
                      onChange={(event) =>
                        updateLine(index, { prix_unitaire_ht: Number(event.target.value) || 0 })
                      }
                    />
                  </Field>
                )}
              </div>

              <div className="mt-3 rounded-xl border bg-[var(--background-alt)] px-3 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  {type === "bs" ? "Resume" : "PT"}
                </p>
                <p className="mt-1 text-sm font-bold">
                  {type === "bs"
                    ? `${Number(line.quantite) || 0} ${line.unite || "u"}`
                    : formatCurrency(lineTotals.total_ttc)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <table className={cn("w-full text-[13px]", type === "bs" ? "min-w-[760px]" : "min-w-[920px]")}>
          <thead className="text-xs font-medium text-[var(--muted)]">
            <tr>
              <th className="w-[210px] pb-2.5 text-start">Article</th>
              <th className="pb-2.5 text-start">{type === "bs" ? "Désignation" : "Libellé"}</th>
              <th className="w-[96px] pb-2.5 text-end">Qté</th>
              {type === "bs" ? (
                <th className="w-[100px] pb-2.5 text-start">Unité</th>
              ) : (
                <th className="w-[120px] pb-2.5 text-end">PU {devise !== "MAD" ? `(${curSymbol})` : ""}</th>
              )}
              <th className="w-[130px] pb-2.5 text-end">
                {type === "bs" ? "Résumé" : `PT ${devise !== "MAD" ? `(${curSymbol})` : ""}`}
              </th>
              <th className="w-[72px] pb-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => {
              const lineTotals = lineSnapshot(line);

              return (
                <tr key={`${index}-${line.produit_id ?? "desktop-new"}`} className="border-t border-[var(--border)] align-middle">
                  <td className="py-2 pr-2.5">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => openProductPicker(index)}
                      title={productLabelForLine(line)}
                      className={cn(
                        "motion-press flex h-9 w-full items-center justify-between gap-2 rounded-md border px-2.5 text-start text-xs disabled:cursor-default disabled:opacity-60",
                        line.produit_id
                          ? "border-[var(--border-strong)] bg-[var(--card)] font-medium text-[var(--foreground)] hover:border-[var(--accent)]"
                          : "border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)] text-[var(--muted-strong)] hover:border-[var(--accent)] hover:text-[var(--foreground)]",
                      )}
                    >
                      <span className="truncate">
                        {line.produit_id ? productLabelForLine(line) : "Choisir..."}
                      </span>
                      {!locked ? (
                        <Package size={13} strokeWidth={1.6} className="shrink-0 text-[var(--muted)]" />
                      ) : null}
                    </button>
                  </td>
                  <td className="py-2.5 pr-2.5">
                    <Input
                      disabled={locked}
                      value={line.designation}
                      onChange={(event) => updateLine(index, { designation: event.target.value })}
                    />
                  </td>
                  <td className="py-2.5 pr-2.5">
                    <Input
                      disabled={locked}
                      type="number"
                      step="0.01"
                      value={line.quantite}
                      className="tabular-nums-lining text-end"
                      onChange={(event) => updateLine(index, { quantite: Number(event.target.value) || 0 })}
                    />
                  </td>
                  <td className="py-2.5 pr-2.5">
                    {type === "bs" ? (
                      <Input
                        disabled={locked}
                        list="product-unit-suggestions"
                        value={line.unite}
                        onChange={(event) => updateLine(index, { unite: event.target.value })}
                      />
                    ) : (
                      <Input
                        disabled={locked}
                        type="number"
                        step="0.01"
                        value={line.prix_unitaire_ht}
                        className="tabular-nums-lining text-end"
                        onChange={(event) =>
                          updateLine(index, { prix_unitaire_ht: Number(event.target.value) || 0 })
                        }
                      />
                    )}
                  </td>
                  <td className={cn("py-2.5 pr-2.5 font-semibold tabular-nums-lining", type !== "bs" && "text-end")}>
                    {type === "bs"
                      ? `${Number(line.quantite) || 0} ${line.unite || "u"}`
                      : formatDocAmount(lineTotals.total_ttc)}
                  </td>
                  <td className="py-2.5">
                    {!locked ? (
                      <Button type="button" variant="ghost" onClick={() => removeLine(index)}>
                        Retirer
                      </Button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const curSymbol = getCurrencySymbol(devise);
  const formatDocAmount = (amount: number) => {
    if (devise === "MAD") {
      return formatCurrency(amount);
    }
    return `${formatCurrency(amount).replace("DH", "").trim()} ${curSymbol}`;
  };

  const renderTotalsCard = () => (
    <div className="haloui-card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">Montants</h3>
        {devise !== "MAD" ? (
          <span className="rounded-md bg-[var(--surface-soft)] px-2 py-0.5 text-xs font-medium text-[var(--muted-strong)]">
            {devise} ({curSymbol})
          </span>
        ) : null}
      </div>

      <div className="divide-y divide-[var(--border)] text-[13px]">
        <div className="flex items-center justify-between px-5 py-2.5">
          <span className="text-[var(--muted)]">{locale === "ar" ? "المجموع (HT)" : "Total brut HT"}</span>
          <span className="tabular-nums-lining font-medium text-[var(--foreground)]">
            {formatDocAmount(computed.totals.total_ht + computed.totals.remise)}
          </span>
        </div>

        {type === "bs" ? null : (
          <>
            <div className="flex items-center justify-between px-5 py-2.5">
              <span className="text-[var(--muted)]">{locale === "ar" ? "تخفيض" : "Remise"}</span>
              <span
                className={cn(
                  "tabular-nums-lining font-medium",
                  computed.totals.remise > 0 ? "text-[var(--danger)]" : "text-[var(--foreground)]",
                )}
              >
                {computed.totals.remise > 0 ? `-${formatDocAmount(computed.totals.remise)}` : formatDocAmount(0)}
              </span>
            </div>

            {tvaEnabled ? (
              <div className="flex items-center justify-between px-5 py-2.5">
                <span className="text-[var(--muted)]">{locale === "ar" ? "الضريبة (TVA)" : "Total TVA"}</span>
                <span className="tabular-nums-lining font-medium text-[var(--foreground)]">
                  {formatDocAmount(computed.totals.total_tva)}
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-between bg-[var(--accent-soft)]/50 px-5 py-3.5">
              <span className="font-semibold text-[var(--foreground)]">
                {tvaEnabled
                  ? locale === "ar" ? "المجموع الصافي (TTC)" : "Total TTC"
                  : locale === "ar" ? "المجموع الصافي" : "Total net"}
              </span>
              <span className="tabular-nums-lining text-lg font-semibold tracking-[-0.02em] text-[var(--accent)]">
                {formatDocAmount(tvaEnabled ? computed.totals.total_ttc : computed.totals.total_ht)}
              </span>
            </div>

            {devise !== "MAD" ? (
              <div className="flex items-center justify-between px-5 py-2.5 text-xs">
                <span className="text-[var(--muted)]">
                  {locale === "ar" ? "المقابل بالدرهم" : "Contre-valeur MAD"}
                </span>
                <span className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                  {formatCurrency((tvaEnabled ? computed.totals.total_ttc : computed.totals.total_ht) * tauxChange)}
                </span>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );

  const renderPaymentCard = (submitLabel?: string) => (
    <div className="haloui-card flex flex-col justify-between overflow-hidden">
      <div className="border-b border-[var(--border)] px-5 py-3.5">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">Paiement</h3>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <Field label={devise !== "MAD" ? `Avance (${curSymbol})` : "Avance"}>
          <Input
            name={isWizard ? undefined : "avance"}
            type="number"
            step="0.01"
            value={advanceValue}
            disabled={locked}
            className="tabular-nums-lining"
            onChange={(event) => setAdvanceValue(Number(event.target.value) || 0)}
          />
        </Field>

        <div className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-2.5">
          <span className="text-xs font-medium text-[var(--muted)]">Reste à payer</span>
          <span className="tabular-nums-lining text-sm font-semibold text-[var(--foreground)]">
            {formatDocAmount(reste)}
          </span>
        </div>

        {devise !== "MAD" ? (
          <div className="flex items-center justify-between px-1 text-xs text-[var(--muted)]">
            <span>{locale === "ar" ? "الباقي بالدرهم" : "Reste en MAD"}</span>
            <span className="tabular-nums-lining font-medium text-[var(--foreground)]">
              {formatCurrency(reste * tauxChange)}
            </span>
          </div>
        ) : null}

        {submitLabel && !locked ? (
          <div className="mt-auto pt-1">
            <SubmitButton className="w-full">{submitLabel}</SubmitButton>
          </div>
        ) : null}

        {locked ? (
          <p className="mt-auto text-xs text-[var(--muted)]">
            Document verrouillé après finalisation.
          </p>
        ) : null}
      </div>
    </div>
  );

  const renderProductPicker = () => (
    <Sheet
      open={productPickerOpen}
      onOpenChange={(open) => {
        if (open) {
          setProductPickerOpen(true);
          return;
        }

        closeProductPicker();
      }}
    >
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl md:max-w-2xl bg-[var(--card)]"
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="border-b border-[var(--border)] px-5 py-4">
            <div className="flex items-baseline gap-2 pr-8">
              <h3 className="text-base font-semibold tracking-[-0.015em] text-[var(--foreground)]">
                Choisir un article
              </h3>
              <span className="tabular-nums-lining text-xs text-[var(--muted)]">
                {filteredProducts.length}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  strokeWidth={1.7}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />
                <Input
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                  placeholder="Rechercher par référence ou désignation..."
                  className="pl-9"
                  autoFocus
                />
              </div>

              <div className="inline-flex h-9 shrink-0 items-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                <button
                  type="button"
                  onClick={() => setCatalogView("list")}
                  aria-label="Vue liste"
                  title="Vue liste"
                  className={cn(
                    "motion-press flex h-full w-8 items-center justify-center rounded-[5px]",
                    catalogView === "list"
                      ? "bg-[var(--card)] text-[var(--accent)] shadow-xs"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                >
                  <List size={15} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogView("grid")}
                  aria-label="Vue grille"
                  title="Vue grille"
                  className={cn(
                    "motion-press flex h-full w-8 items-center justify-center rounded-[5px]",
                    catalogView === "grid"
                      ? "bg-[var(--card)] text-[var(--accent)] shadow-xs"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                >
                  <LayoutGrid size={15} strokeWidth={1.7} />
                </button>
              </div>
            </div>
          </div>

          {/* Scannable Catalog List / Grid */}
          <div className="flex-1 overflow-y-auto">
            {filteredProducts.length ? (
              catalogView === "grid" ? (
                <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2">
                  {filteredProducts.map((product) => {
                    const quantityValue = productQuantities[product.id] ?? "1";

                    return (
                      <div
                        key={product.id}
                        className="motion-tile group flex flex-col justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5 hover:border-[var(--accent)]"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-medium text-[var(--foreground)] transition-colors group-hover:text-[var(--accent)]">
                              {product.designation ?? product.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                              <span className="tabular-nums-lining truncate">{product.ref || "ART"}</span>
                              <span>·</span>
                              <span>{product.unite || "u"}</span>
                            </div>
                          </div>

                          {isPricingDocument ? (
                            <span className="tabular-nums-lining shrink-0 text-[13px] font-semibold text-[var(--foreground)]">
                              {formatCurrency(Number(product.prix_ht ?? 0))}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => adjustCatalogQuantity(product.id, -1)}
                              className="motion-press flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)]"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              step="0.01"
                              min="1"
                              value={quantityValue}
                              onChange={(event) => setCatalogQuantity(product.id, event.target.value)}
                              className="tabular-nums-lining h-7 w-11 rounded-md border border-[var(--border)] bg-[var(--card)] text-center text-xs font-medium text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => adjustCatalogQuantity(product.id, 1)}
                              className="motion-press flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)]"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => addProductFromCatalog(product, quantityValue)}
                            className="motion-press inline-flex h-7 items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-foreground)] hover:brightness-[1.08]"
                          >
                            <Plus size={13} strokeWidth={2} />
                            <span>Ajouter</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
              <div className="divide-y divide-[var(--border)]">
                {filteredProducts.map((product) => {
                  const quantityValue = productQuantities[product.id] ?? "1";

                  return (
                    <div
                      key={product.id}
                      className="group flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition-colors duration-150 hover:bg-[var(--surface-soft)]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-[var(--foreground)] group-hover:text-[var(--accent)] transition-colors">
                          {product.designation ?? product.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--muted)]">
                          <span className="tabular-nums-lining">{product.ref || "ART"}</span>
                          <span>·</span>
                          <span>{product.unite || "u"}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        {isPricingDocument ? (
                          <span className="tabular-nums-lining w-[92px] text-end text-[13px] font-semibold text-[var(--foreground)]">
                            {formatCurrency(Number(product.prix_ht ?? 0))}
                          </span>
                        ) : null}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => adjustCatalogQuantity(product.id, -1)}
                            className="motion-press flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)]"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="0.01"
                            min="1"
                            value={quantityValue}
                            onChange={(event) => setCatalogQuantity(product.id, event.target.value)}
                            className="tabular-nums-lining h-7 w-11 rounded-md border border-[var(--border)] bg-[var(--card)] text-center text-xs font-medium text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => adjustCatalogQuantity(product.id, 1)}
                            className="motion-press flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--border-strong)]"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => addProductFromCatalog(product, quantityValue)}
                          className="motion-press inline-flex h-7.5 items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 text-xs font-medium text-[var(--accent-foreground)] hover:brightness-[1.08]"
                        >
                          <Plus size={13} strokeWidth={2} />
                          <span>Ajouter</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)]">
                  <Package size={18} strokeWidth={1.6} />
                </div>
                <p className="mt-3 text-sm font-medium text-[var(--foreground)]">Aucun article trouvé</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Essayez une autre référence ou désignation.
                </p>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );

  const renderPartySheet = () => (
    <Sheet
      open={partySheetOpen}
      onOpenChange={(open) => {
        if (open) {
          setPartySheetOpen(true);
          return;
        }

        closePartySheet();
      }}
    >
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] md:max-w-[520px] bg-[var(--card)]"
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="border-b border-[var(--border)] px-5 py-4">
            <h3 className="pr-8 text-base font-semibold tracking-[-0.015em] text-[var(--foreground)]">
              {type === "bc" ? "Nouveau fournisseur" : "Nouveau client"}
            </h3>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <div className="grid gap-3.5">
              <Field label={type === "bc" ? "Nom ou raison sociale *" : "Nom ou raison sociale *"}>
                <Input
                  value={partyDraft.name}
                  onChange={(event) => updatePartyDraft("name", event.target.value)}
                  placeholder={type === "bc" ? "Ex : Société Atlas SARL" : "Ex : Société Moderne ou M. Bennani"}
                  autoFocus
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Téléphone">
                  <Input
                    value={partyDraft.phone}
                    onChange={(event) => updatePartyDraft("phone", event.target.value)}
                    placeholder="0539 00 00 00"
                    className="tabular-nums-lining"
                  />
                </Field>
                <Field label="ICE">
                  <Input
                    value={partyDraft.ice}
                    onChange={(event) => updatePartyDraft("ice", event.target.value)}
                    placeholder="001234567800000"
                    className="tabular-nums-lining"
                  />
                </Field>
              </div>

              <Field label="Adresse">
                <Textarea
                  value={partyDraft.address}
                  onChange={(event) => updatePartyDraft("address", event.target.value)}
                  placeholder="Adresse, quartier, ville"
                  className="min-h-[68px] resize-none"
                />
              </Field>

              <Field label="Email">
                <Input
                  type="email"
                  value={partyDraft.email}
                  onChange={(event) => updatePartyDraft("email", event.target.value)}
                  placeholder="contact@domaine.ma"
                />
              </Field>

              <Field label="Remarques">
                <Textarea
                  value={partyDraft.notes}
                  onChange={(event) => updatePartyDraft("notes", event.target.value)}
                  placeholder="Notes optionnelles"
                  className="min-h-[64px] resize-none"
                />
              </Field>

              {partyCreateError ? (
                <div className="rounded-md border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
                  {partyCreateError}
                </div>
              ) : null}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-soft)] px-5 py-3">
            <Button
              type="button"
              variant="secondary"
              onClick={closePartySheet}
              disabled={isCreatingParty}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={submitQuickParty}
              disabled={isCreatingParty}
            >
              <Check size={14} strokeWidth={2} />
              <span>{isCreatingParty ? "Enregistrement..." : "Enregistrer"}</span>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <div className="motion-enter grid gap-4">
      <datalist id="product-unit-suggestions">
        {availableUnits.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <PageHeading
        eyebrow={DOCUMENT_TYPE_LABELS[type]}
        title={
          document
            ? `${compactTypeLabel} #${document.numero}`
            : type === "bl" || type === "bs" || type === "bc"
              ? "Nouveau bon"
              : `Nouveau ${compactTypeLabel.toLowerCase()}`
        }
        description={stepHelp}
        actions={
          document ? (
            <>
              <Link href={`/print/${printSegmentForType(type)}/${document.id}`} target="_blank">
                <Button variant="secondary">Imprimer / PDF</Button>
              </Link>
              {type === "devis" ? (
                <>
                  <form action={convertDocumentAction}>
                    <input type="hidden" name="source_id" value={document.id} />
                    <input type="hidden" name="target_type" value="facture" />
                    <Button type="submit" variant="secondary">
                      Créer la facture
                    </Button>
                  </form>
                  <form action={convertDocumentAction}>
                    <input type="hidden" name="source_id" value={document.id} />
                    <input type="hidden" name="target_type" value="bl" />
                    <Button type="submit" variant="secondary">
                      Créer le bon de livraison
                    </Button>
                  </form>
                </>
              ) : type === "bl" ? (
                <form action={convertDocumentAction}>
                  <input type="hidden" name="source_id" value={document.id} />
                  <input type="hidden" name="target_type" value="facture" />
                  <Button type="submit" variant="secondary">
                    Créer la facture
                  </Button>
                </form>
              ) : null}
            </>
          ) : (
            <Link href={`/${slug}`}>
              <Button variant="secondary">Retour à la liste</Button>
            </Link>
          )
        }
      />

      {document ? (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[var(--background-alt)] px-3 py-1 text-xs font-semibold">
              {DOCUMENT_STATUS_LABELS[document.status as keyof typeof DOCUMENT_STATUS_LABELS]}
            </span>
            <span className="text-sm text-[var(--muted)]">
              Créé par {document.created_by_name ?? "—"} le {formatDateLong(document.created_at)}
            </span>
            <span className="text-sm text-[var(--muted)]">
              Modifié par {document.updated_by_name ?? "—"} le {formatDateLong(document.updated_at)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {document.status === "brouillon" ? (
              <form action={updateDocumentStatusAction}>
                <input type="hidden" name="id" value={document.id} />
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="status" value="valide" />
                <Button type="submit">Finaliser</Button>
              </form>
            ) : null}
            {document.status !== "imprime" ? (
              <form action={updateDocumentStatusAction}>
                <input type="hidden" name="id" value={document.id} />
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="status" value="imprime" />
                <Button type="submit" variant="secondary">
                  Marquer terminé
                </Button>
              </form>
            ) : null}
          </div>
        </Card>
      ) : null}

      <form action={saveDocumentAction} className="grid gap-4">
        <input type="hidden" name="id" value={document?.id ?? ""} />
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="status" value={document?.status ?? "brouillon"} />
        <input type="hidden" name="parent_document_id" value={document?.parent_document_id ?? ""} />
        <input type="hidden" name="lines_json" value={JSON.stringify(lines)} />
        <input type="hidden" name="devise" value={devise} />
        <input type="hidden" name="taux_change" value={String(tauxChange)} />

        {isWizard ? (
          <>
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="notes" value={notes} />
            <input type="hidden" name="avance" value={String(advanceValue)} />
            <input type="hidden" name="branch_id" value={branchId} />
            <input type="hidden" name="source_branch_id" value={sourceBranchId} />
            <input type="hidden" name="destination_branch_id" value={destinationBranchId} />
            <input type="hidden" name="client_id" value={clientId} />
            <input type="hidden" name="fournisseur_id" value={fournisseurId} />
          </>
        ) : null}

        {isWizard ? (
          <>
            <div className="haloui-card grid grid-cols-1 divide-y divide-[var(--border)] overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {wizardSteps.map((step) => {
                const active = currentStep === step.id;
                const complete = currentStep > step.id;

                return (
                  <button
                    key={step.id}
                    type="button"
                    disabled={!complete && step.id !== currentStep}
                    onClick={() => {
                      if (complete) setCurrentStep(step.id);
                    }}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 text-start transition-colors",
                      active && "bg-[var(--accent-soft)]/60",
                      complete && "cursor-pointer hover:bg-[var(--surface-soft)]",
                      !complete && !active && "cursor-default opacity-60",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                        active || complete
                          ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                          : "border border-[var(--border-strong)] bg-[var(--card)] text-[var(--muted)]",
                      )}
                    >
                      {complete ? <Check size={13} strokeWidth={2.2} /> : step.id}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block truncate text-[13px]",
                          active ? "font-semibold text-[var(--accent)]" : "font-medium text-[var(--foreground)]",
                        )}
                      >
                        {step.title}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--muted)]">
                        {step.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {currentStep === 1 ? (
              <Card key="step-1" className="motion-enter grid gap-4">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <Field label="Numéro">
                    <Input value="Attribué à l'enregistrement" readOnly />
                  </Field>
                  <Field label="Date">
                    <AppDateInput value={date} onChange={setDate} />
                  </Field>
                  {type === "bs" || !multiBranchesEnabled || branches.length <= 1 ? null : (
                    <Field label="Magasin">
                      <Select value={branchId || "none"} onValueChange={(val) => setBranchId(val === "none" ? "" : val)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sélectionner</SelectItem>
                          {branches.map((branch) => (
                            <SelectItem key={branch.id} value={String(branch.id)}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                </div>

                {type === "bs" ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Magasin de départ">
                      <Select value={sourceBranchId || "none"} onValueChange={(val) => setSourceBranchId(val === "none" ? "" : val)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sélectionner</SelectItem>
                          {branches.map((branch) => (
                            <SelectItem key={branch.id} value={String(branch.id)}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Magasin d'arrivée">
                      <Select value={destinationBranchId || "none"} onValueChange={(val) => setDestinationBranchId(val === "none" ? "" : val)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sélectionner</SelectItem>
                          {branches.map((branch) => (
                            <SelectItem key={branch.id} value={String(branch.id)}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                ) : (
                  renderPartyField()
                )}

                {type !== "bs" ? renderCurrencySection() : null}

                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
                  {type === "bs" ? (
                    sourceBranchId && destinationBranchId ? (
                      sourceBranchId === destinationBranchId ? (
                        "Choisissez deux magasins différents pour continuer."
                      ) : (
                        <>
                          Départ: <strong className="text-[var(--foreground)]">{selectedSourceBranch?.name}</strong>, arrivée:{" "}
                          <strong className="text-[var(--foreground)]">{selectedDestinationBranch?.name}</strong>.
                        </>
                      )
                    ) : (
                      "Choisissez le magasin de départ puis le magasin d'arrivée."
                    )
                  ) : branchId && selectedParty ? (
                    <>
                      Document préparé pour <strong className="text-[var(--foreground)]">{selectedParty.name}</strong>, magasin{" "}
                      <strong className="text-[var(--foreground)]">{selectedBranch?.name}</strong>.
                    </>
                  ) : (
                    `Choisissez le magasin puis ${partyLabel.toLowerCase()} pour continuer.`
                  )}
                </div>
              </Card>
            ) : null}

            {currentStep === 2 ? <div key="step-2" className="motion-enter">{renderLineSection()}</div> : null}

            {currentStep === 3 ? (
              <div key="step-3" className="motion-enter grid gap-4">
                {/* Unified Metadata Strip */}
                <div className="haloui-card grid grid-cols-1 divide-y divide-[var(--border)] overflow-hidden sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                  <div className="px-4 py-3">
                    <p className="text-xs font-medium text-[var(--muted)]">Numéro</p>
                    <p className="mt-0.5 text-sm font-semibold text-[var(--foreground)]">Auto</p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-xs font-medium text-[var(--muted)]">Date</p>
                    <p className="tabular-nums-lining mt-0.5 text-sm font-semibold text-[var(--foreground)]">{date}</p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-xs font-medium text-[var(--muted)]">
                      {type === "bs" ? "Départ" : "Magasin"}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[var(--foreground)]">
                      {type === "bs" ? selectedSourceBranch?.name || "—" : selectedBranch?.name || "—"}
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-xs font-medium text-[var(--muted)]">
                      {type === "bs" ? "Arrivée" : partyLabel}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[var(--foreground)]">
                      {type === "bs" ? selectedDestinationBranch?.name || "—" : selectedParty?.name || "—"}
                    </p>
                  </div>
                </div>

                {/* Articles Verification Table */}
                <div className="haloui-card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">Articles</h3>
                    <span className="tabular-nums-lining text-xs text-[var(--muted)]">
                      {lines.filter((l) => l.designation.trim()).length}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[13px]">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium text-[var(--muted)]">
                          <th className="px-5 py-2 text-start">Désignation</th>
                          <th className="px-4 py-2 text-end">Qté</th>
                          {type !== "bs" ? (
                            <>
                              <th className="px-4 py-2 text-end">PU</th>
                              <th className="px-5 py-2 text-end">Total HT</th>
                            </>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {lines
                          .filter((l) => l.designation.trim())
                          .map((line, idx) => {
                            const snap = lineSnapshot(line);
                            return (
                              <tr key={`${idx}-${line.produit_id ?? "rev"}`}>
                                <td className="px-5 py-2.5 text-[var(--foreground)]">{line.designation}</td>
                                <td className="tabular-nums-lining px-4 py-2.5 text-end text-[var(--muted-strong)]">
                                  {line.quantite} {line.unite || "u"}
                                </td>
                                {type !== "bs" ? (
                                  <>
                                    <td className="tabular-nums-lining px-4 py-2.5 text-end text-[var(--muted-strong)]">
                                      {formatDocAmount(Number(line.prix_unitaire_ht) || 0)}
                                    </td>
                                    <td className="tabular-nums-lining px-5 py-2.5 text-end font-medium text-[var(--foreground)]">
                                      {formatDocAmount(snap.total_ht)}
                                    </td>
                                  </>
                                ) : null}
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals & Payment */}
                <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
                  {renderTotalsCard()}
                  {renderPaymentCard("Créer le document")}
                </div>

                {/* Compact Optional Notes */}
                <div className="haloui-card p-4">
                  <Field label="Notes (optionnel)">
                    <Textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Conditions, délai de validité, observations..."
                      className="min-h-[68px] resize-none"
                    />
                  </Field>
                </div>
              </div>
            ) : null}

            <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[var(--muted)]">
                {currentStep === 1
                  ? "Commencez par choisir le bon contexte."
                  : currentStep === 2
                    ? hasFilledLine
                      ? "Articles prêts pour la vérification."
                      : "Ajoutez au moins un article avant de continuer."
                    : "Dernière vérification avant l'enregistrement."}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                {currentStep > 1 ? (
                  <Button type="button" variant="secondary" onClick={() => setCurrentStep((current) => (current - 1) as WizardStep)}>
                    Retour
                  </Button>
                ) : null}
                {currentStep < 3 ? (
                  <Button
                    type="button"
                    onClick={goNext}
                    disabled={currentStep === 1 ? !stepOneReady : !hasFilledLine}
                  >
                    Continuer
                  </Button>
                ) : null}
              </div>
            </Card>
          </>
        ) : (
          <>
            <Card className="grid gap-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Numéro">
                  <Input value={document?.numero ? String(document.numero) : "Attribué à l'enregistrement"} readOnly />
                </Field>
                <Field label="Date">
                  <AppDateInput
                    name="date"
                    value={date}
                    disabled={locked}
                    onChange={setDate}
                  />
                </Field>
              </div>

              {type === "bs" ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Magasin de départ">
                    <Select
                      name="source_branch_id"
                      value={sourceBranchId || "none"}
                      disabled={locked}
                      onValueChange={(val) => setSourceBranchId(val === "none" ? "" : val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sélectionner</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={String(branch.id)}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Magasin d'arrivée">
                    <Select
                      name="destination_branch_id"
                      value={destinationBranchId || "none"}
                      disabled={locked}
                      onValueChange={(val) => setDestinationBranchId(val === "none" ? "" : val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sélectionner</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={String(branch.id)}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {multiBranchesEnabled && branches.length > 1 && (
                    <Field label="Magasin">
                      <Select
                        name="branch_id"
                        value={branchId || "none"}
                        disabled={locked}
                        onValueChange={(val) => setBranchId(val === "none" ? "" : val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sélectionner</SelectItem>
                          {branches.map((branch) => (
                            <SelectItem key={branch.id} value={String(branch.id)}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  )}
                  {renderPartyField()}
                </div>
              )}

              {type !== "bs" ? renderCurrencySection() : null}

              <Field label="Notes">
                <Textarea
                  name="notes"
                  value={notes}
                  className="min-h-24"
                  disabled={locked}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </Field>
            </Card>

            {renderLineSection()}

            <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
              {renderTotalsCard()}
              {renderPaymentCard("Mettre à jour")}
            </div>
          </>
        )}
      </form>
      {renderPartySheet()}
      {renderProductPicker()}
    </div>
  );
}

function stringValue(value: number | string | null | undefined) {
  return value == null ? "" : String(value);
}

function getWizardSteps(type: DocumentKind, locale: "fr" | "ar" = "fr") {
  if (locale === "ar") {
    if (type === "bs") {
      return [
        { id: 1 as const, title: "المحل الأصل والوجهة", description: "اختر الماڭازات اللي غاتحول السلعة بيناتهم." },
        { id: 2 as const, title: "السلعة والمنتوجات", description: "حدد السلعة والكميات اللي غاتخرج." },
        { id: 3 as const, title: "المراجعة والتأكيد", description: "تأكد من الحساب وسجل الوثيقة." },
      ];
    }
    if (type === "bc") {
      return [
        { id: 1 as const, title: "الماڭازا والفورنيسور", description: "حدد المحل والمورد." },
        { id: 2 as const, title: "السلعة المطلوبة", description: "حدد السلعة والكميات المراد طلبها." },
        { id: 3 as const, title: "المراجعة والتأكيد", description: "تأكد من الحساب وسجل الطلب." },
      ];
    }
    return [
      { id: 1 as const, title: "الماڭازا والكليان", description: "حدد المحل والزبون المعني بالوثيقة." },
      { id: 2 as const, title: "السلعة والكميات", description: "حدد السلعة، الأثمنة، والتخفيضات." },
      { id: 3 as const, title: "المراجعة والتأكيد", description: "تأكد من الحساب وسجل الوثيقة." },
    ];
  }

  if (type === "bs") {
    return [
      { id: 1 as const, title: "Départ & arrivée", description: "Choisissez les deux magasins." },
      { id: 2 as const, title: "Articles", description: "Ajoutez les produits à déplacer." },
      { id: 3 as const, title: "Vérifier", description: "Contrôlez puis enregistrez." },
    ];
  }

  if (type === "bc") {
    return [
      { id: 1 as const, title: "Magasin & fournisseur", description: "Choisissez où livrer." },
      { id: 2 as const, title: "Articles", description: "Ajoutez les produits à commander." },
      { id: 3 as const, title: "Vérifier", description: "Contrôlez puis enregistrez." },
    ];
  }

  return [
    { id: 1 as const, title: "Magasin & client", description: "Choisissez à qui le document sert." },
    { id: 2 as const, title: "Articles", description: "Ajoutez les produits à préparer." },
    { id: 3 as const, title: "Vérifier", description: "Contrôlez puis enregistrez." },
  ];
}

function printSegmentForType(type: DocumentKind) {
  if (type === "bl") return "bon-livraison";
  if (type === "bs") return "bon-sortie";
  if (type === "bc") return "bon-commande";
  return type;
}
