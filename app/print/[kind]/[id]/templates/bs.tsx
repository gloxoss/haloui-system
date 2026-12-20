import {
  AddressBar,
  InfoCard,
  InfoField,
  InfoGrid,
  LedgerTable,
  PrintDocumentHeader,
  PrintPage,
  SignatureStrip,
  type PrintDocumentContext,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";

export default function BonSortieTemplate({
  company,
  document,
  sourceBranch,
  destinationBranch,
}: PrintDocumentContext) {
  const minRows = 4;
  const emptyRowsCount = Math.max(0, minRows - document.lines.length);

  return (
    <PrintPage className="flex h-full min-h-[inherit] flex-col justify-between text-[#0f172a]">
      <div className="flex flex-col gap-5">
        <PrintDocumentHeader
          company={company}
          title="Bon de sortie"
          eyebrow="Mouvement interne"
          reference={`BS-${document.numero}`}
          date={formatPrintDate(document.date)}
        />

        <div className="grid grid-cols-2 gap-8">
          <InfoCard title="Magasin expéditeur (départ)">
            <InfoGrid columns={1}>
              <InfoField
                label="Magasin source"
                value={sourceBranch?.name || document.source_branch_name || "Dépôt central"}
              />
              <InfoField label="Date de sortie" value={formatPrintDate(document.date)} />
              <InfoField label="N° bon de sortie" value={`BS-${document.numero}`} />
            </InfoGrid>
          </InfoCard>

          <InfoCard title="Magasin destinataire (arrivée)">
            <InfoGrid columns={1}>
              <InfoField
                label="Magasin de destination"
                value={destinationBranch?.name || document.destination_branch_name || "Magasin"}
              />
              <InfoField label="Adresse société" value={company.address} />
              <InfoField label="Référence interne" value={`MVT-${document.id}`} />
            </InfoGrid>
          </InfoCard>
        </div>

        <LedgerTable>
          <table className="w-full border-collapse text-[12px]">
            <colgroup>
              <col className="w-[62%]" />
              <col className="w-[20%]" />
              <col className="w-[18%]" />
            </colgroup>
            <thead className="bg-white text-[10.5px] font-semibold text-slate-600">
              <tr>
                <th className="border-b border-slate-900 px-3 py-2 text-left">
                  Désignation article
                </th>
                <th className="border-b border-slate-900 px-3 py-2 text-right">
                  Quantité sortie
                </th>
                <th className="border-b border-slate-900 px-3 py-2 text-right">
                  Unité
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/80 bg-white">
              {document.lines.map((line, index) => (
                <tr key={`${line.id ?? "line"}-${index}`} className="align-top">
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {line.designation}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                    {line.quantite}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-500">
                    {line.unite || "u"}
                  </td>
                </tr>
              ))}
              {Array.from({ length: emptyRowsCount }).map((_, idx) => (
                <tr key={`empty-bs-${idx}`} className="h-[32px]">
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2" />
                </tr>
              ))}
            </tbody>
          </table>
        </LedgerTable>

        {document.notes ? (
          <InfoCard title="Remarques et motif de sortie">
            <div className="text-[11.5px] leading-relaxed text-slate-700">
              {document.notes}
            </div>
          </InfoCard>
        ) : null}
      </div>

      <div className="mt-auto flex flex-col gap-5 pt-6">
        <SignatureStrip
          left={`Responsable : ${sourceBranch?.name || "Magasin source"}`}
          right={`Réceptionnaire : ${destinationBranch?.name || "Magasin destination"}`}
        />
        <AddressBar company={company} />
      </div>
    </PrintPage>
  );
}
