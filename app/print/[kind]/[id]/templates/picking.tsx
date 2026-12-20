import {
  AddressBar,
  InfoCard,
  InfoField,
  InfoGrid,
  LedgerTable,
  PrintDocumentHeader,
  PrintPage,
  SignatureStrip,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";
import { type CompanyRecord, type PickingListRecord } from "@/lib/types";

export type PrintPickingContext = {
  company: CompanyRecord;
  pickingList: PickingListRecord;
};

export default function PickingTemplate({
  company,
  pickingList,
}: PrintPickingContext) {
  const items = pickingList.items || [];

  return (
    <PrintPage className="flex h-full min-h-[inherit] flex-col justify-between text-[#0f172a]">
      <div className="flex flex-col gap-5">
        <PrintDocumentHeader
          company={company}
          title="Feuille de préparation"
          eyebrow="Entrepôt WMS · Itinéraire S-Shape"
          reference={pickingList.document_numero}
          date={formatPrintDate(pickingList.date_document)}
        />

        <div className="grid grid-cols-3 gap-6">
          <InfoCard title="Document et destination">
            <InfoGrid columns={1}>
              <InfoField label="N° document" value={pickingList.document_numero} />
              <InfoField
                label="Client / Destinataire"
                value={pickingList.client_ou_destinataire || "Magasin central"}
              />
            </InfoGrid>
          </InfoCard>

          <InfoCard title="Origine et volume">
            <InfoGrid columns={1}>
              <InfoField
                label="Dépôt d'enlèvement"
                value={pickingList.depot_source_nom || "Entrepôt principal"}
              />
              <InfoField
                label="Volume"
                value={`${pickingList.total_articles} unité(s) · ${pickingList.total_lignes} ligne(s)`}
              />
            </InfoGrid>
          </InfoCard>

          <InfoCard title="Directives">
            <p className="py-1.5 text-[11px] leading-relaxed text-slate-600">
              Suivez l&apos;ordre séquentiel S-Shape des emplacements et cochez chaque article après contrôle.
            </p>
          </InfoCard>
        </div>

        <LedgerTable>
          <table className="w-full border-collapse text-[11px]">
            <thead className="bg-white text-[10px] font-semibold text-slate-600">
              <tr>
                <th className="w-[46px] border-b border-slate-900 px-2 py-2 text-center">
                  N°
                </th>
                <th className="w-[120px] border-b border-slate-900 px-2 py-2 text-left">
                  Emplacement
                </th>
                <th className="w-[115px] border-b border-slate-900 px-2 py-2 text-left">
                  Zone / Allée
                </th>
                <th className="border-b border-slate-900 px-2 py-2 text-left">
                  Désignation et référence
                </th>
                <th className="w-[95px] border-b border-slate-900 px-2 py-2 text-right">
                  Qté demandée
                </th>
                <th className="w-[62px] border-b border-slate-900 px-2 py-2 text-center">
                  Prélevé
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/80 bg-white">
              {items.map((item) => (
                <tr key={item.ordre_picking}>
                  <td className="px-2 py-2 text-center font-medium text-slate-600 tabular-nums">
                    {item.ordre_picking}
                  </td>
                  <td className="px-2 py-2 font-semibold text-slate-900 tabular-nums">
                    {item.emplacement_code}
                  </td>
                  <td className="px-2 py-2 text-slate-600">
                    Zone {item.zone} · Allée {item.allee}
                  </td>
                  <td className="px-2 py-2">
                    <div className="font-medium text-slate-900 leading-snug">
                      {item.produit_designation}
                    </div>
                    <div className="text-[9.5px] text-slate-500 tabular-nums">
                      Réf. {item.produit_ref}
                      {item.code_barre ? ` · EAN ${item.code_barre}` : ""}
                    </div>
                  </td>
                  <td className="px-2 py-2 text-right font-semibold text-slate-900 tabular-nums">
                    {item.quantite_demandee} {item.unite}
                  </td>
                  <td className="px-2 py-2 text-center">
                    <div className="mx-auto h-3.5 w-3.5 border border-slate-600" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </LedgerTable>
      </div>

      <div className="mt-auto flex flex-col gap-5 pt-6">
        <SignatureStrip
          left="Préparateur / Magasinier"
          right="Contrôle et expédition"
        />
        <AddressBar company={company} />
      </div>
    </PrintPage>
  );
}
