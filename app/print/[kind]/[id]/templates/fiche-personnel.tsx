import Image from "next/image";

import {
  PrintLogo,
  PrintPage,
  type PrintEmployeeContext,
  dottedValue,
  formatPrintAmount,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";

function extractCity(address?: string | null): string {
  if (!address) return "";
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : "";
}

export default function FichePersonnelTemplate({
  company,
  employee,
}: PrintEmployeeContext) {
  const currentDate = new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());

  const city = extractCity(company.address);
  const matricule = String(employee.numero).startsWith("EMP-")
    ? String(employee.numero)
    : `EMP-${String(employee.numero).padStart(3, "0")}`;

  return (
    <PrintPage className="flex h-full min-h-[inherit] flex-col justify-between text-[#0f172a]">
      <div className="space-y-6">
        {/* Archival Bilingual Masthead */}
        <header className="flex items-start justify-between gap-6 border-b-[1.5px] border-slate-900 pb-4">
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
            <div className="text-[10.5px] font-medium text-slate-500">
              Dossier du personnel
            </div>
            <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-slate-900 leading-tight">
              {matricule}
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-500">
              Édité le {currentDate}
            </div>
          </div>
        </header>

        {/* Quiet Document Title Row */}
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-400/80 pb-2.5">
          <h1 className="text-[17px] font-semibold tracking-tight text-slate-900">
            Fiche individuelle du personnel
          </h1>
          <span
            dir="rtl"
            className="font-[var(--font-arabic)] text-[14px] font-medium text-slate-600"
          >
            بطاقة معلومات المستخدم
          </span>
        </div>

        {/* Main Content: Paper Ledger Left, Portrait Right */}
        <div className="grid grid-cols-[1fr_54mm] items-start gap-7">
          <div className="space-y-6">
            {/* Section 1: État civil */}
            <section>
              <SectionTitle>État civil et identité</SectionTitle>
              <div className="divide-y divide-slate-400/80">
                <LedgerPair
                  left={{ label: "Nom", value: employee.nom }}
                  right={{ label: "Prénom", value: employee.prenom }}
                />
                <LedgerPair
                  left={{
                    label: "Date et lieu de naissance",
                    value: [formatPrintDate(employee.date_naissance), employee.lieu_naissance]
                      .filter(Boolean)
                      .join(", "),
                  }}
                  right={{
                    label: "Situation familiale",
                    value: employee.etat_civil || "—",
                  }}
                />
                <LedgerPair
                  left={{
                    label: "N° CNSS",
                    value: employee.cnss || "—",
                    numeric: true,
                  }}
                  right={{ label: "Nationalité", value: "Marocaine" }}
                />
              </div>
            </section>

            {/* Section 2: Situation professionnelle */}
            <section>
              <SectionTitle>Situation professionnelle</SectionTitle>
              <div className="divide-y divide-slate-400/80">
                <LedgerPair
                  left={{
                    label: "Date d'embauche",
                    value: formatPrintDate(employee.date_entree),
                    numeric: true,
                  }}
                  right={{
                    label: "Date de sortie",
                    value: employee.date_sortie
                      ? formatPrintDate(employee.date_sortie)
                      : "En activité",
                    numeric: Boolean(employee.date_sortie),
                  }}
                />
                <LedgerPair
                  left={{
                    label: "Salaire de base déclaré",
                    value:
                      employee.salaire > 0
                        ? `${formatPrintAmount(employee.salaire)} MAD`
                        : "—",
                    numeric: true,
                  }}
                  right={{ label: "Statut", value: "Salarié sous contrat" }}
                />
              </div>
            </section>

            {/* Section 3: Coordonnées */}
            <section>
              <SectionTitle>Coordonnées</SectionTitle>
              <div className="divide-y divide-slate-400/80">
                <LedgerRow
                  label="Téléphone"
                  value={employee.telephone}
                  numeric
                />
                <LedgerRow
                  label="Adresse de résidence"
                  value={employee.adresse || "—"}
                  tall
                />
              </div>
            </section>
          </div>

          {/* Right Column: Portrait & Meta */}
          <aside className="space-y-5">
            <div>
              <SectionTitle>Photo d&apos;identité</SectionTitle>
              <div className="mt-2 flex h-[56mm] w-full items-center justify-center overflow-hidden border border-slate-500 bg-slate-50/60">
                {employee.photo_path ? (
                  <Image
                    src={employee.photo_path}
                    alt={`${employee.prenom} ${employee.nom}`}
                    width={300}
                    height={380}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="px-4 text-center text-[10.5px] leading-snug text-slate-400">
                    <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-slate-500 text-slate-400">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <circle cx="12" cy="8" r="4" />
                        <path d="M6 20v-2a6 6 0 0 1 12 0v2" />
                      </svg>
                    </div>
                    Format 35 × 45 mm
                  </div>
                )}
              </div>
            </div>

            <div>
              <SectionTitle>Classement</SectionTitle>
              <dl className="mt-1 divide-y divide-slate-400/80 text-[11px]">
                {city ? (
                  <div className="flex justify-between py-1.5">
                    <dt className="text-slate-500">Ville</dt>
                    <dd className="font-medium text-slate-900">{city}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900">Ressources humaines</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-500">Date</dt>
                  <dd className="font-medium text-slate-900 tabular-nums">
                    {currentDate}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* Signatures: Clean Hairline Paper Blocks */}
        <div className="grid grid-cols-2 gap-8 pt-6">
          <div className="flex min-h-[28mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="text-[11px] font-medium text-slate-900">
                Signature du salarié
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                Je certifie exacts les renseignements ci-dessus.
              </div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-6 text-[10px] text-slate-400">
              {city ? `${city}, le ` : "Le "}
            </div>
          </div>

          <div className="flex min-h-[28mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="text-[11px] font-medium text-slate-900">
                Direction et cachet
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                Pour {company.name}
              </div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-6 text-[10px] text-slate-400">
              Visa autorisé
            </div>
          </div>
        </div>
      </div>

      {/* Archival Legal Footer */}
      <footer className="mt-6 border-t border-slate-500 pt-2.5">
        <div className="flex items-start justify-between gap-6 text-[9.5px] leading-relaxed text-slate-500">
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
    </PrintPage>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="border-b border-slate-900 pb-1 text-[11px] font-semibold text-slate-900">
      {children}
    </h2>
  );
}

function LedgerPair({
  left,
  right,
}: {
  left: { label: string; value: string | null | undefined; numeric?: boolean };
  right: { label: string; value: string | null | undefined; numeric?: boolean };
}) {
  return (
    <div className="grid grid-cols-2 gap-6 py-2">
      <div className="space-y-0.5">
        <div className="text-[10px] text-slate-500">{left.label}</div>
        <div
          className={`text-[12px] font-medium text-slate-900 ${
            left.numeric ? "tabular-nums" : ""
          }`}
        >
          {dottedValue(left.value)}
        </div>
      </div>
      <div className="space-y-0.5">
        <div className="text-[10px] text-slate-500">{right.label}</div>
        <div
          className={`text-[12px] font-medium text-slate-900 ${
            right.numeric ? "tabular-nums" : ""
          }`}
        >
          {dottedValue(right.value)}
        </div>
      </div>
    </div>
  );
}

function LedgerRow({
  label,
  value,
  numeric = false,
  tall = false,
}: {
  label: string;
  value: string | null | undefined;
  numeric?: boolean;
  tall?: boolean;
}) {
  return (
    <div className={`space-y-0.5 py-2 ${tall ? "min-h-[16mm]" : ""}`}>
      <div className="text-[10px] text-slate-500">{label}</div>
      <div
        className={`text-[12px] font-medium text-slate-900 ${
          numeric ? "tabular-nums" : ""
        }`}
      >
        {dottedValue(value)}
      </div>
    </div>
  );
}
