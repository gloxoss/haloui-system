import Image from "next/image";

import { PrintLayout } from "@/components/print/print-layout";
import { getThemeSettings } from "@/lib/data";
import {
  type BranchRecord,
  type CompanyRecord,
  type DocumentLineInput,
  type DocumentRecord,
  type EmployeeRecord,
  type EntityRecord,
} from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/utils";

export type PrintableDocument = DocumentRecord & {
  branch_name?: string | null;
  source_branch_name?: string | null;
  destination_branch_name?: string | null;
  client_name?: string | null;
  fournisseur_name?: string | null;
  created_by_name?: string | null;
  updated_by_name?: string | null;
  lines: DocumentLineInput[];
  amount_in_words: string;
};

export type PrintableAttestation = {
  id: number;
  employe_id: number;
  date: string;
  type: string;
  contenu_genere: string;
  created_by: number | null;
  created_at: string;
  numero: number;
  nom: string;
  prenom: string;
  date_naissance: string;
  lieu_naissance: string;
  etat_civil: string;
  date_entree: string;
  date_sortie: string;
  cnss: string;
  adresse: string;
  telephone: string;
  salaire: number;
  photo_path: string;
};

export const ARABIC_ADDRESS = "المقر الاجتماعي - المركز التجاري";

export function PrintPage({
  children,
  className,
  theme,
}: {
  children: React.ReactNode;
  className?: string;
  theme?: string;
}) {
  const activeTheme = theme || getThemeSettings().preset;
  return (
    <PrintLayout className={className} theme={activeTheme}>
      {children}
    </PrintLayout>
  );
}

export function PrintLogo({
  company,
  size = "large",
  className = "",
}: {
  company: CompanyRecord;
  size?: "small" | "large";
  className?: string;
}) {
  const isCustomLogo =
    Boolean(company.logo_path) &&
    !company.logo_path?.startsWith("/assets/logo") &&
    !company.logo_path?.startsWith("/assets/brand-icon");

  if (isCustomLogo && company.logo_path) {
    const dimensions = size === "large" ? { width: 180, height: 75 } : { width: 140, height: 60 };
    return (
      <div className={className}>
        <Image
          src={company.logo_path}
          alt={company.name}
          width={dimensions.width}
          height={dimensions.height}
          className={
            size === "large"
              ? "h-14 w-auto max-w-[180px] object-contain"
              : "h-11 w-auto max-w-[140px] object-contain"
          }
          priority
        />
      </div>
    );
  }

  // Modern corporate emblem mark
  const iconPx = size === "large" ? 48 : 40;
  return (
    <div className={`flex items-center ${className}`}>
      <Image
        src="/assets/brand-icon.svg"
        alt={company.name}
        width={iconPx}
        height={iconPx}
        style={{ width: `${iconPx}px`, height: `${iconPx}px` }}
        className="rounded-xl object-contain shadow-xs shrink-0"
        priority
      />
    </div>
  );
}

export function PrintDocumentHeader({
  company,
  title,
  eyebrow = "Document commercial",
  reference,
  date,
}: {
  company: CompanyRecord;
  title: string;
  eyebrow?: string;
  reference?: string;
  date?: string;
}) {
  return (
    <header className="flex items-start justify-between gap-6 border-b-[1.5px] border-slate-900 pb-4 text-[#0f172a]">
      <div className="flex items-start gap-3.5">
        <PrintLogo company={company} size="large" className="shrink-0" />
        <div className="space-y-0.5 text-[11px] leading-snug text-slate-600">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-[13px] font-semibold tracking-tight text-slate-900">
              {company.name}
            </span>
            {company.arabic_name ? (
              <span
                dir="rtl"
                className="font-[var(--font-arabic)] text-[12px] font-medium text-slate-700"
              >
                {company.arabic_name}
              </span>
            ) : null}
          </div>
          {company.address ? <div>{company.address}</div> : null}
          <div className="flex flex-wrap gap-x-3 tabular-nums">
            {company.phone || company.gsm ? (
              <span>Tél. {company.phone || company.gsm}</span>
            ) : null}
            {company.ice ? <span>ICE {company.ice}</span> : null}
          </div>
        </div>
      </div>

      <div className="shrink-0 text-right tabular-nums">
        <div className="text-[10.5px] font-medium text-slate-500">{eyebrow}</div>
        <h1 className="mt-0.5 text-[18px] font-semibold leading-tight tracking-tight text-slate-900">
          {title}
        </h1>
        {reference ? (
          <div className="mt-0.5 text-[11px] font-medium text-slate-900">{reference}</div>
        ) : null}
        {date ? <div className="mt-0.5 text-[10.5px] text-slate-500">{date}</div> : null}
      </div>
    </header>
  );
}

export function InfoCard({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-white ${className}`}>
      {title ? (
        <h2 className="mb-2 border-b border-slate-900 pb-1 text-[11px] font-semibold text-slate-900">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

export function InfoGrid({
  children,
  columns = 2,
}: {
  children: React.ReactNode;
  columns?: 1 | 2;
}) {
  return (
    <div
      className={
        columns === 2
          ? "grid grid-cols-2 gap-x-6 gap-y-2"
          : "divide-y divide-slate-400/80"
      }
    >
      {children}
    </div>
  );
}

export function InfoField({
  label,
  value,
  align = "left",
}: {
  label: string;
  value: React.ReactNode;
  align?: "left" | "right";
}) {
  const displayValue = value === null || value === undefined || value === "" ? "—" : value;

  return (
    <div className={`py-1.5 ${align === "right" ? "text-right" : ""}`}>
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="mt-0.5 text-[12px] font-medium leading-snug text-slate-900 tabular-nums">
        {displayValue}
      </div>
    </div>
  );
}

export function PartyCard({
  title,
  party,
}: {
  title: string;
  party?: EntityRecord | null;
}) {
  return (
    <InfoCard title={title}>
      <div className="space-y-0.5 text-[11.5px] leading-snug text-slate-700">
        <div className="text-[13px] font-semibold text-slate-900">
          {party?.name || "Client comptoir"}
        </div>
        {party?.address ? <div>{party.address}</div> : null}
        <div className="flex flex-wrap gap-x-3 pt-0.5 text-[11px] text-slate-600 tabular-nums">
          <span>Tél. {party?.phone || "—"}</span>
          {party?.ice ? <span>ICE {party.ice}</span> : null}
        </div>
      </div>
    </InfoCard>
  );
}

export function LedgerTable({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`border border-slate-800 bg-white ${className}`}>
      {children}
    </div>
  );
}

export function TotalsBox({
  rows,
}: {
  rows: Array<{ label: string; value: React.ReactNode; strong?: boolean }>;
}) {
  return (
    <div className="totals-box border border-slate-800 bg-white">
      <div className="border-b border-slate-800 bg-slate-50/70 px-3 py-1.5 text-[11px] font-semibold text-slate-900">
        Totaux
      </div>
      <div>
        {rows.map((row, index) => (
          <div
            key={`${row.label}-${index}`}
            className={`flex items-baseline justify-between gap-4 px-3 py-1.5 tabular-nums ${
              index < rows.length - 1 ? "border-b border-slate-400" : ""
            } ${
              row.strong
                ? "text-[13px] font-semibold text-slate-900"
                : "text-[11.5px] font-medium text-slate-700"
            }`}
          >
            <span>{row.label}</span>
            <span className={row.strong ? "text-slate-900" : "text-slate-800"}>
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SignatureStrip({
  left,
  right,
  compact = false,
  signatureData,
  signedByName,
  signedAt,
}: {
  left: string;
  right: string;
  compact?: boolean;
  signatureData?: string;
  signedByName?: string;
  signedAt?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-8 pt-2 text-[11px]">
      <div
        className={`flex flex-col justify-between border-t-[1.5px] border-slate-700 pt-2 ${
          compact ? "min-h-[18mm]" : "min-h-[24mm]"
        }`}
      >
        <div className="font-medium text-slate-900">{left}</div>
        <div className="border-b border-dotted border-slate-600 pt-4 text-[9.5px] text-slate-500">
          Date et signature
        </div>
      </div>
      <div
        className={`flex flex-col justify-between border-t-[1.5px] border-slate-700 pt-2 ${
          compact ? "min-h-[18mm]" : "min-h-[24mm]"
        }`}
      >
        <div className="font-medium text-slate-900">{right}</div>
        {signatureData ? (
          <div className="my-1 flex flex-col items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={signatureData}
              alt="Signature"
              className="max-h-[14mm] object-contain"
            />
            <div className="mt-0.5 text-[9.5px] text-slate-600 tabular-nums">
              Signé numériquement par {signedByName || "le client"}
              {signedAt ? ` le ${signedAt}` : ""}
            </div>
          </div>
        ) : (
          <div className="border-b border-dotted border-slate-600 pt-4 text-[9.5px] text-slate-500">
            Cachet et visa
          </div>
        )}
      </div>
    </div>
  );
}

export function AddressBar({
  company,
  compact = false,
}: {
  company: CompanyRecord;
  compact?: boolean;
}) {
  return (
    <footer
      className={`border-t-[1.5px] border-slate-700 ${
        compact ? "pt-2 text-[9px]" : "pt-2.5 text-[9.5px]"
      } leading-relaxed text-slate-600`}
    >
      <div className="flex items-start justify-between gap-6">
        <div>
          <span className="font-medium text-slate-800">{company.name}</span>
          {company.address ? <span> · {company.address}</span> : null}
          <div className="tabular-nums">
            {[
              company.phone ? `Tél. ${company.phone}` : "",
              company.gsm ? `GSM ${company.gsm}` : "",
              company.ice ? `ICE ${company.ice}` : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </div>
        <div className="shrink-0 text-right tabular-nums">
          {company.arabic_name ? (
            <div
              dir="rtl"
              className="font-[var(--font-arabic)] font-medium text-slate-700"
            >
              {company.arabic_name}
            </div>
          ) : null}
          <div>
            {[
              company.rc ? `RC ${company.rc}` : "",
              company.if_number ? `IF ${company.if_number}` : "",
              company.tp ? `TP ${company.tp}` : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </div>
      </div>
    </footer>
  );
}

export function BilingualAddressBar({ company }: { company: CompanyRecord }) {
  return (
    <div className="mt-auto flex items-end justify-between gap-6 text-[11px] leading-5 text-[var(--print-text)]">
      <div className="flex-1">@ {company.address} - Tel: {company.phone || "-"} - GSM: {company.gsm || "-"}</div>
      <div className="flex-1 text-right font-[var(--font-arabic)]">
        {company.arabic_name ? `${company.arabic_name} - ` : ""}{company.address}
      </div>
    </div>
  );
}

export function PlainDocumentHeading({
  company,
}: {
  company: CompanyRecord;
}) {
  return (
    <div className="mb-3 flex justify-center">
      <div className="text-center">
        <PrintLogo company={company} />
      </div>
    </div>
  );
}

export function formatPrintAmount(value: number | string | null | undefined) {
  const numeric = typeof value === "string" ? Number(value) : value ?? 0;
  return formatNumber(numeric);
}

export function formatPrintDate(value: string | null | undefined) {
  return value ? formatDate(value) : "—";
}

export function filterPrintableLines(lines: DocumentLineInput[]) {
  return lines.filter((line) => {
    const hasDesignation = Boolean(line.designation?.trim());
    const hasProduct = line.produit_id != null;
    const hasPrice = Number(line.prix_unitaire_ht) > 0;
    const hasStoredTotal = Number(line.total_ht) > 0;
    const hasDiscount = Number(line.remise) > 0;

    return hasDesignation || hasProduct || hasPrice || hasStoredTotal || hasDiscount;
  });
}

export function dottedValue(value: string | null | undefined) {
  return value?.trim() ? value : " ";
}

export function resolvePartyLine(party: EntityRecord | null | undefined) {
  if (!party) {
    return "—";
  }

  return [party.name, party.address].filter(Boolean).join(", ");
}

export function extractDateFromNotes(notes: string | null | undefined) {
  const match = notes?.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\b/);
  return match?.[1] ?? null;
}

export type PrintDocumentContext = {
  company: CompanyRecord;
  document: PrintableDocument;
  branch?: BranchRecord | null;
  sourceBranch?: BranchRecord | null;
  destinationBranch?: BranchRecord | null;
  party?: EntityRecord | null;
};

export type PrintEmployeeContext = {
  company: CompanyRecord;
  employee: EmployeeRecord;
  paper?: "jaune" | "blanc";
};

export type PrintAttestationContext = {
  company: CompanyRecord;
  attestation: PrintableAttestation;
};
