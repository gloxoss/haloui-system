import { getCurrencySymbol } from "@/lib/exchange-rates";
import {
  AddressBar,
  LedgerTable,
  PrintLogo,
  PrintPage,
  SignatureStrip,
  TotalsBox,
  type PrintDocumentContext,
  filterPrintableLines,
  formatPrintAmount,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";

type ClassicDocumentTemplateProps = PrintDocumentContext & {
  title: string;
  partyTitle: string;
  signatureLeft?: string;
  signatureRight?: string;
  footerNote?: React.ReactNode;
};

export default function ClassicDocumentTemplate({
  company,
  document,
  party,
  title,
  partyTitle,
  signatureLeft = "Signature client",
  signatureRight = "La direction",
  footerNote,
}: ClassicDocumentTemplateProps) {
  const printableLines = filterPrintableLines(document.lines);
  const lineCount = printableLines.length;

  const dev = document.devise || "MAD";
  const isForeign = dev !== "MAD";
  const curSymbol = getCurrencySymbol(dev);
  const baseRate = Number(document.taux_change) || 1;
  const totalBase = Number(document.total_ttc_base) || Number(document.total_ttc) * baseRate;

  const isCompact = lineCount > 7;
  const isUltraCompact = lineCount > 13;

  const minRows = lineCount > 5 ? 0 : 3;
  const emptyRowsCount = Math.max(0, minRows - lineCount);

  return (
    <PrintPage className="flex min-h-full flex-col justify-between text-[#0f172a]">
      <div className={`flex flex-col ${isCompact ? "gap-3.5" : "gap-5"}`}>
        {/* Archival Bilingual Masthead */}
        <header
          className={`flex items-start justify-between gap-6 border-b border-slate-900 ${
            isCompact ? "pb-3" : "pb-4"
          }`}
        >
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
              Document commercial
            </div>
            <h1
              className={`mt-0.5 ${
                isCompact ? "text-[18px]" : "text-[20px]"
              } font-semibold leading-tight tracking-tight text-slate-900`}
            >
              {title}
            </h1>
            <div className="mt-0.5 text-[11.5px] font-medium text-slate-900">
              N° {document.numero}
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-500">
              {formatPrintDate(document.date)}
            </div>
          </div>
        </header>

        {/* Recipient Block: Clean Hairline Rule */}
        <section className="border-b border-slate-600 pb-3">
          <div className="mb-1 text-[10px] font-medium text-slate-600">
            Destinataire ({partyTitle || "Client"})
          </div>
          <div className="grid grid-cols-2 items-start gap-6">
            <div>
              <div className="text-[13px] font-semibold text-slate-900">
                {party?.name || "Client comptoir"}
              </div>
              {party?.address ? (
                <div className="mt-0.5 text-[11px] text-slate-600">{party.address}</div>
              ) : null}
            </div>
            <div className="space-y-0.5 text-right text-[11px] text-slate-600 tabular-nums">
              {party?.phone ? (
                <div>
                  Tél. <span className="font-medium text-slate-900">{party.phone}</span>
                </div>
              ) : null}
              {party?.ice ? (
                <div>
                  ICE <span className="font-medium text-slate-900">{party.ice}</span>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* Line Items Table */}
        <LedgerTable>
          <table className="w-full border-collapse">
            <colgroup>
              <col className="w-[54%]" />
              <col className="w-[12%]" />
              <col className="w-[17%]" />
              <col className="w-[17%]" />
            </colgroup>
            <thead className="bg-slate-50/80 text-[10.5px] font-semibold text-slate-800">
              <tr>
                <th
                  className={`border-b border-r border-slate-800 ${
                    isCompact ? "px-2 py-1.5" : "px-3 py-2"
                  } text-left`}
                >
                  Désignation
                </th>
                <th
                  className={`border-b border-r border-slate-800 ${
                    isCompact ? "px-2 py-1.5" : "px-2 py-2"
                  } text-right`}
                >
                  Qté
                </th>
                <th
                  className={`border-b border-r border-slate-800 ${
                    isCompact ? "px-2 py-1.5" : "px-3 py-2"
                  } text-right`}
                >
                  {isForeign ? `P.U. HT (${curSymbol})` : "P.U. HT"}
                </th>
                <th
                  className={`border-b border-slate-800 ${
                    isCompact ? "px-2 py-1.5" : "px-3 py-2"
                  } text-right`}
                >
                  {isForeign ? `Montant TTC (${curSymbol})` : "Montant TTC"}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {printableLines.map((line, index) => {
                const totalLine = Number(line.total_ht) * (1 + Number(line.tva_rate) / 100);
                const cellPad = isUltraCompact
                  ? "py-1 text-[11px]"
                  : isCompact
                  ? "py-1.5 text-[11.5px]"
                  : "py-2.5 text-[12px]";
                const hasBottom = index < printableLines.length - 1 || emptyRowsCount > 0;

                return (
                  <tr key={`${line.id ?? "line"}-${index}`} className="align-top">
                    <td
                      className={`border-r border-slate-400 px-3 ${cellPad} ${
                        hasBottom ? "border-b border-slate-400" : ""
                      } font-medium text-slate-900`}
                    >
                      {line.designation}
                    </td>
                    <td
                      className={`border-r border-slate-400 px-2 ${cellPad} ${
                        hasBottom ? "border-b border-slate-400" : ""
                      } text-right text-slate-700 tabular-nums`}
                    >
                      {line.quantite}
                      {line.unite && line.unite !== "u" ? ` ${line.unite}` : ""}
                    </td>
                    <td
                      className={`border-r border-slate-400 px-3 ${cellPad} ${
                        hasBottom ? "border-b border-slate-400" : ""
                      } text-right text-slate-700 tabular-nums`}
                    >
                      {formatPrintAmount(line.prix_unitaire_ht)}
                    </td>
                    <td
                      className={`px-3 ${cellPad} ${
                        hasBottom ? "border-b border-slate-400" : ""
                      } text-right font-semibold text-slate-900 tabular-nums`}
                    >
                      {formatPrintAmount(totalLine)}
                    </td>
                  </tr>
                );
              })}

              {Array.from({ length: emptyRowsCount }).map((_, idx) => {
                const hasBottom = idx < emptyRowsCount - 1;
                return (
                  <tr key={`empty-row-${idx}`} className="h-[28px]">
                    <td
                      className={`border-r border-slate-400 px-3 py-1 ${
                        hasBottom ? "border-b border-slate-400" : ""
                      }`}
                    />
                    <td
                      className={`border-r border-slate-400 px-2 py-1 ${
                        hasBottom ? "border-b border-slate-400" : ""
                      }`}
                    />
                    <td
                      className={`border-r border-slate-400 px-3 py-1 ${
                        hasBottom ? "border-b border-slate-400" : ""
                      }`}
                    />
                    <td
                      className={`px-3 py-1 ${hasBottom ? "border-b border-slate-400" : ""}`}
                    />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </LedgerTable>
      </div>

      {/* Bottom Closing Section */}
      <div
        className={`mt-auto flex flex-col ${
          isCompact ? "gap-3 pt-3" : "gap-5 pt-5"
        } break-inside-avoid page-break-inside-avoid`}
      >
        <div className="grid grid-cols-[1fr_66mm] items-start gap-8">
          <div
            className={`${
              isCompact ? "text-[11px]" : "text-[11.5px]"
            } space-y-2 leading-relaxed text-slate-600`}
          >
            <div>
              <div className="text-[10.5px] text-slate-500">
                {title.toLowerCase() === "facture"
                  ? "Arrêtée la présente facture à la somme de :"
                  : `Arrêté le présent ${title.toLowerCase()} à la somme de :`}
              </div>
              <div className="mt-0.5 text-[12px] font-medium text-slate-900">
                {document.amount_in_words}
              </div>
            </div>
            {document.notes ? (
              <div className="border-t border-slate-400/80 pt-1.5 text-[10.5px] text-slate-600">
                <span className="font-medium text-slate-800">Remarques :</span> {document.notes}
              </div>
            ) : null}
            {footerNote ? (
              <div className="text-[10px] text-slate-500">{footerNote}</div>
            ) : null}
          </div>

          <TotalsBox
            rows={[
              {
                label: isForeign ? `Total TTC (${curSymbol})` : "Total TTC",
                value: isForeign
                  ? `${formatPrintAmount(document.total_ttc)} ${curSymbol}`
                  : `${formatPrintAmount(document.total_ttc)} MAD`,
                strong: true,
              },
              ...(Number(document.avance) > 0
                ? [
                    {
                      label: isForeign ? `Avance (${curSymbol})` : "Avance",
                      value: isForeign
                        ? `${formatPrintAmount(document.avance)} ${curSymbol}`
                        : `${formatPrintAmount(document.avance)} MAD`,
                    },
                    {
                      label: isForeign ? `Reste à payer (${curSymbol})` : "Reste à payer",
                      value: isForeign
                        ? `${formatPrintAmount(document.reste)} ${curSymbol}`
                        : `${formatPrintAmount(document.reste)} MAD`,
                      strong: true,
                    },
                  ]
                : []),
              ...(isForeign
                ? [
                    {
                      label: "Taux de change",
                      value: `1 ${dev} = ${baseRate.toFixed(4)} MAD`,
                    },
                    {
                      label: "Total converti MAD",
                      value: `${formatPrintAmount(totalBase)} MAD`,
                      strong: true,
                    },
                  ]
                : []),
            ]}
          />
        </div>

        <SignatureStrip
          left={signatureLeft}
          right={document.signed_at ? "Bon pour accord (signé)" : signatureRight}
          compact={isCompact}
          signatureData={document.signature_data}
          signedByName={document.signed_by_name}
          signedAt={document.signed_at}
        />
        <AddressBar company={company} compact={isCompact} />
      </div>
    </PrintPage>
  );
}
