import {
  AddressBar,
  InfoCard,
  InfoField,
  InfoGrid,
  LedgerTable,
  PrintDocumentHeader,
  PrintPage,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";
import { type BranchRecord, type CompanyRecord, type StockTransfertRecord } from "@/lib/types";

export type PrintTransfertContext = {
  company: CompanyRecord;
  transfert: StockTransfertRecord;
  sourceBranch?: BranchRecord | null;
  destinationBranch?: BranchRecord | null;
};

export default function BonTransfertTemplate({
  company,
  transfert,
  sourceBranch,
  destinationBranch,
}: PrintTransfertContext) {
  const lines = transfert.lignes || [];
  const minRows = 5;
  const emptyRowsCount = Math.max(0, minRows - lines.length);

  const isRecu = transfert.statut === "recu";
  const isTransit = transfert.statut === "en_transit";

  const statusLabel = isRecu
    ? "Réceptionné et validé"
    : isTransit
    ? "En cours d'acheminement"
    : "Brouillon / Préparation";

  return (
    <PrintPage className="flex h-full min-h-[inherit] flex-col justify-between text-[#0f172a]">
      <div className="flex flex-col gap-5">
        <PrintDocumentHeader
          company={company}
          title="Bon de transfert"
          eyebrow="Contrôle inter-dépôts"
          reference={transfert.numero}
          date={formatPrintDate(transfert.date_expedition || transfert.date_transfert)}
        />

        <div className="grid grid-cols-2 gap-8">
          <InfoCard title="Dépôt expéditeur (départ)">
            <InfoGrid columns={1}>
              <InfoField
                label="Dépôt source"
                value={sourceBranch?.name || transfert.source_branch_name || "Dépôt central"}
              />
              <InfoField
                label="Date d'expédition"
                value={formatPrintDate(transfert.date_expedition || transfert.date_transfert)}
              />
              <InfoField
                label="Expédié par"
                value={transfert.expedie_par_nom || "Responsable logistique"}
              />
            </InfoGrid>
          </InfoCard>

          <InfoCard title="Dépôt destinataire (arrivée)">
            <InfoGrid columns={1}>
              <InfoField
                label="Dépôt destinataire"
                value={destinationBranch?.name || transfert.destination_branch_name || "Magasin"}
              />
              <InfoField label="Statut" value={statusLabel} />
              <InfoField
                label="Réceptionné par"
                value={
                  transfert.date_reception
                    ? `${transfert.recu_par_nom || "Validé"} (${formatPrintDate(transfert.date_reception)})`
                    : "En attente de réception"
                }
              />
            </InfoGrid>
          </InfoCard>
        </div>

        <InfoCard title="Transport et véhicule">
          <div className="grid grid-cols-3 gap-6 py-1 text-[11px]">
            <div>
              <div className="text-[10px] text-slate-500">Chauffeur</div>
              <div className="mt-0.5 font-medium text-slate-900">
                {transfert.chauffeur_nom || "Non spécifié"}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Matricule véhicule</div>
              <div className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {transfert.vehicule_matricule || "Non spécifié"}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Réf. lettre de voiture</div>
              <div className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {transfert.bon_transport_ref || "—"}
              </div>
            </div>
          </div>
        </InfoCard>

        <LedgerTable>
          <table className="w-full border-collapse text-[11px]">
            <colgroup>
              <col className="w-[12%]" />
              <col className="w-[38%]" />
              <col className="w-[12%]" />
              <col className="w-[12%]" />
              <col className="w-[10%]" />
              <col className="w-[16%]" />
            </colgroup>
            <thead className="bg-white text-[10.5px] font-semibold text-slate-600">
              <tr>
                <th className="border-b border-slate-900 px-2 py-2 text-left">Réf.</th>
                <th className="border-b border-slate-900 px-2 py-2 text-left">
                  Désignation article
                </th>
                <th className="border-b border-slate-900 px-2 py-2 text-right">
                  Expédié
                </th>
                <th className="border-b border-slate-900 px-2 py-2 text-right">Reçu</th>
                <th className="border-b border-slate-900 px-2 py-2 text-right">Écart</th>
                <th className="border-b border-slate-900 px-2 py-2 text-left">
                  Observations
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/80 bg-white">
              {lines.map((line, index) => {
                const qteExp = Number(line.quantite_expediee);
                const qteRec = isRecu ? Number(line.quantite_recue) : null;
                const ecart = isRecu ? Number(line.ecart) : null;

                return (
                  <tr key={`${line.id}-${index}`} className="align-top">
                    <td className="px-2 py-2 text-[10px] text-slate-500 tabular-nums">
                      {line.produit_ref || "—"}
                    </td>
                    <td className="px-2 py-2 font-medium text-slate-900">
                      {line.designation}
                    </td>
                    <td className="px-2 py-2 text-right text-slate-800 tabular-nums">
                      {qteExp} {line.unite || "u"}
                    </td>
                    <td className="px-2 py-2 text-right text-slate-800 tabular-nums">
                      {qteRec !== null ? `${qteRec} ${line.unite || "u"}` : "—"}
                    </td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums">
                      {ecart !== null ? (
                        <span
                          className={
                            ecart < 0 ? "text-red-700" : ecart > 0 ? "text-slate-900" : "text-slate-500"
                          }
                        >
                          {ecart > 0 ? `+${ecart}` : ecart}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-2 py-2 text-[10px] text-slate-600">
                      {line.motif_ecart || (isRecu && ecart === 0 ? "Conforme" : "—")}
                    </td>
                  </tr>
                );
              })}

              {Array.from({ length: emptyRowsCount }).map((_, idx) => (
                <tr key={`empty-bt-${idx}`} className="h-[28px]">
                  <td className="px-2 py-1.5" />
                  <td className="px-2 py-1.5" />
                  <td className="px-2 py-1.5" />
                  <td className="px-2 py-1.5" />
                  <td className="px-2 py-1.5" />
                  <td className="px-2 py-1.5" />
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-900 bg-white text-[11px] font-semibold">
              <tr>
                <td colSpan={2} className="px-2 py-2 text-right text-slate-600">
                  Totaux
                </td>
                <td className="px-2 py-2 text-right text-slate-900 tabular-nums">
                  {transfert.total_quantite_expediee}
                </td>
                <td className="px-2 py-2 text-right text-slate-900 tabular-nums">
                  {isRecu ? transfert.total_quantite_recue : "—"}
                </td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {isRecu ? (
                    <span className={Number(transfert.total_ecart) < 0 ? "text-red-700" : "text-slate-900"}>
                      {transfert.total_ecart}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-2 py-2 text-[10px] font-medium text-slate-600">
                  {isRecu && transfert.total_ecart === 0
                    ? "Conforme"
                    : isRecu && Number(transfert.total_ecart) < 0
                    ? "Avarie / Manquant"
                    : ""}
                </td>
              </tr>
            </tfoot>
          </table>
        </LedgerTable>

        {transfert.notes || transfert.motif_ecart_global ? (
          <InfoCard title="Observations générales">
            <div className="space-y-1 text-[11px] leading-relaxed text-slate-700">
              {transfert.notes ? (
                <div>
                  <span className="font-medium text-slate-900">Motif : </span>
                  {transfert.notes}
                </div>
              ) : null}
              {transfert.motif_ecart_global ? (
                <div className="text-red-700">
                  <span className="font-medium">Constat à l&apos;arrivée : </span>
                  {transfert.motif_ecart_global}
                </div>
              ) : null}
            </div>
          </InfoCard>
        ) : null}
      </div>

      <div className="mt-auto flex flex-col gap-5 pt-6">
        <div className="grid grid-cols-3 gap-6 text-[11px]">
          <div className="flex min-h-[24mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="font-medium text-slate-900">Visa expéditeur</div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {transfert.expedie_par_nom || sourceBranch?.name || "Magasin source"}
              </div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-4 text-[9.5px] text-slate-400">
              Départ
            </div>
          </div>

          <div className="flex min-h-[24mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="font-medium text-slate-900">Visa transporteur</div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {transfert.chauffeur_nom || "Prise en charge"}
              </div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-4 text-[9.5px] text-slate-400">
              Signature chauffeur
            </div>
          </div>

          <div className="flex min-h-[24mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="font-medium text-slate-900">Visa réceptionnaire</div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {transfert.recu_par_nom || destinationBranch?.name || "Magasin destinataire"}
              </div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-4 text-[9.5px] text-slate-400">
              Arrivée
            </div>
          </div>
        </div>

        <AddressBar company={company} />
      </div>
    </PrintPage>
  );
}
