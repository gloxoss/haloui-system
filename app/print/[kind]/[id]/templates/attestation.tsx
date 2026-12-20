import {
  AddressBar,
  PrintLogo,
  PrintPage,
  type PrintAttestationContext,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";
import { parseAttestationPayload } from "@/lib/attestations";

export default function AttestationTemplate({
  company,
  attestation,
}: PrintAttestationContext) {
  const payload = parseAttestationPayload(
    attestation.contenu_genere,
    attestation.type,
    attestation.date,
  );

  return (
    <PrintPage className="flex min-h-[inherit] flex-col justify-between bg-white text-[#0f172a]">
      <div>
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
              <div className="text-[10.5px] text-slate-500">
                Ressources humaines
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right text-[11px] text-slate-600 tabular-nums">
            {payload.ville ? `${payload.ville}, le ` : "Le "}
            {formatPrintDate(payload.date || attestation.date)}
          </div>
        </header>

        {/* Optional Reference / Objet */}
        {payload.objet ? (
          <div className="mt-5 text-[11.5px] text-slate-600">
            <span className="font-medium text-slate-900">Objet : </span>
            {payload.objet}
          </div>
        ) : null}

        {/* Centered Document Title */}
        <div className="my-10 text-center">
          <h1 className="inline-block border-b border-slate-900 pb-1.5 text-[18px] font-semibold tracking-tight text-slate-900">
            {payload.title}
          </h1>
        </div>

        {/* Letter Body */}
        <div className="mx-auto my-6 max-w-[160mm]">
          <p className="whitespace-pre-line text-justify text-[13.5px] leading-[1.9] text-slate-800">
            {payload.body}
          </p>
        </div>

        {/* Hairline Signature Block */}
        <div className="mt-14 flex justify-end">
          <div className="flex min-h-[30mm] w-[70mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="text-[11px] font-medium text-slate-900">
                {payload.signataire || "La direction générale"}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                Signature et cachet de l&apos;établissement
              </div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-8 text-[9.5px] text-slate-400">
              Visa autorisé
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto pt-8">
        <AddressBar company={company} />
      </div>
    </PrintPage>
  );
}
