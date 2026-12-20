import {
  AddressBar,
  InfoCard,
  InfoField,
  InfoGrid,
  LedgerTable,
  PrintDocumentHeader,
  PrintPage,
  formatPrintAmount,
  formatPrintDate,
} from "@/app/print/[kind]/[id]/templates/shared";
import { INVENTAIRE_STATUT_LABELS, INVENTAIRE_TYPE_LABELS } from "@/lib/constants";
import { type BranchRecord, type CompanyRecord, type InventaireRecord } from "@/lib/types";

export type PrintInventaireContext = {
  company: CompanyRecord;
  inventaire: InventaireRecord;
  branch?: BranchRecord | null;
};

export default function InventaireTemplate({
  company,
  inventaire,
  branch,
}: PrintInventaireContext) {
  const lines = inventaire.lignes || [];
  const isCloture = inventaire.statut === "cloture";
  const typeConfig = INVENTAIRE_TYPE_LABELS[inventaire.type_inventaire] || {
    label: inventaire.type_inventaire,
  };
  const statutConfig = INVENTAIRE_STATUT_LABELS[inventaire.statut] || {
    label: inventaire.statut,
  };

  const title = isCloture
    ? "Procès-verbal d'inventaire"
    : "Feuille de comptage d'inventaire";

  return (
    <PrintPage className="flex h-full min-h-[inherit] flex-col justify-between text-[#0f172a]">
      <div className="flex flex-col gap-5">
        <PrintDocumentHeader
          company={company}
          title={title}
          eyebrow="Gestion des stocks"
          reference={inventaire.numero}
          date={formatPrintDate(inventaire.date_debut || inventaire.created_at)}
        />

        <div className="grid grid-cols-3 gap-6">
          <InfoCard title="Paramètres">
            <InfoGrid columns={1}>
              <InfoField label="Type d'inventaire" value={typeConfig.label} />
              <InfoField
                label="Périmètre"
                value={inventaire.critere_filtre || "Ensemble du magasin"}
              />
              <InfoField label="Statut" value={statutConfig.label} />
            </InfoGrid>
          </InfoCard>

          <InfoCard title="Magasin">
            <InfoGrid columns={1}>
              <InfoField
                label="Point de vente / Dépôt"
                value={branch?.name || inventaire.branch_name || "Dépôt principal"}
              />
              <InfoField
                label="Date de clôture"
                value={
                  inventaire.date_cloture ? formatPrintDate(inventaire.date_cloture) : "En cours"
                }
              />
              <InfoField
                label="Supervisé par"
                value={inventaire.cloture_par_nom || "Équipe magasin"}
              />
            </InfoGrid>
          </InfoCard>

          <InfoCard title="Synthèse">
            <InfoGrid columns={1}>
              <InfoField
                label="Articles comptés"
                value={`${inventaire.total_comptes} / ${inventaire.total_articles}`}
              />
              <InfoField
                label="Écart net (unités)"
                value={
                  inventaire.total_ecarts_qte > 0
                    ? `+${inventaire.total_ecarts_qte} u`
                    : `${inventaire.total_ecarts_qte} u`
                }
              />
              <InfoField
                label="Valorisation écart (HT)"
                value={`${
                  inventaire.total_valeur_ecart_ht > 0 ? "+" : ""
                }${formatPrintAmount(inventaire.total_valeur_ecart_ht)} MAD`}
              />
            </InfoGrid>
          </InfoCard>
        </div>

        {inventaire.notes ? (
          <div className="border-b border-slate-400/80 pb-2 text-[11px] text-slate-700">
            <span className="font-medium text-slate-900">Observations : </span>
            {inventaire.notes}
          </div>
        ) : null}

        <LedgerTable>
          <table className="w-full border-collapse text-[10.5px]">
            <thead className="bg-white text-[10px] font-semibold text-slate-600">
              <tr>
                <th className="w-[100px] border-b border-slate-900 px-2 py-2 text-left">
                  Réf / EAN
                </th>
                <th className="border-b border-slate-900 px-2 py-2 text-left">
                  Désignation
                </th>
                <th className="w-[95px] border-b border-slate-900 px-2 py-2 text-left">
                  Rayon
                </th>
                <th className="w-[70px] border-b border-slate-900 px-2 py-2 text-right">
                  Théorique
                </th>
                <th className="w-[70px] border-b border-slate-900 px-2 py-2 text-right">
                  Physique
                </th>
                <th className="w-[62px] border-b border-slate-900 px-2 py-2 text-right">
                  Écart
                </th>
                <th className="w-[82px] border-b border-slate-900 px-2 py-2 text-right">
                  Écart HT
                </th>
                <th className="w-[120px] border-b border-slate-900 px-2 py-2 text-left">
                  Motif
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/80 bg-white">
              {lines.map((l, index) => {
                const hasCount = l.statut_comptage !== "non_compte";
                const isEcart = l.ecart_quantite !== 0;

                return (
                  <tr
                    key={l.id || index}
                    className={isEcart && isCloture ? "bg-slate-50" : ""}
                  >
                    <td className="px-2 py-1.5 text-[9.5px] text-slate-500 tabular-nums">
                      {l.code_barre || l.ref || "—"}
                    </td>
                    <td className="px-2 py-1.5 font-medium text-slate-900">
                      {l.designation}
                    </td>
                    <td className="px-2 py-1.5 text-slate-600">
                      {l.rayon || l.categorie || "—"}
                    </td>
                    <td className="px-2 py-1.5 text-right text-slate-700 tabular-nums">
                      {l.stock_theorique} {l.unite || "u"}
                    </td>
                    <td className="px-2 py-1.5 text-right font-medium text-slate-900 tabular-nums">
                      {hasCount ? `${l.stock_physique} ${l.unite || "u"}` : "—"}
                    </td>
                    <td
                      className={`px-2 py-1.5 text-right font-semibold tabular-nums ${
                        l.ecart_quantite < 0
                          ? "text-red-700"
                          : l.ecart_quantite > 0
                          ? "text-slate-900"
                          : "text-slate-500"
                      }`}
                    >
                      {hasCount
                        ? l.ecart_quantite > 0
                          ? `+${l.ecart_quantite}`
                          : `${l.ecart_quantite}`
                        : "—"}
                    </td>
                    <td
                      className={`px-2 py-1.5 text-right font-semibold tabular-nums ${
                        l.valeur_ecart_ht < 0
                          ? "text-red-700"
                          : l.valeur_ecart_ht > 0
                          ? "text-slate-900"
                          : "text-slate-500"
                      }`}
                    >
                      {hasCount
                        ? `${l.valeur_ecart_ht > 0 ? "+" : ""}${formatPrintAmount(l.valeur_ecart_ht)}`
                        : "—"}
                    </td>
                    <td className="px-2 py-1.5 text-[9.5px] text-slate-500">
                      {l.motif_ecart || (isEcart ? "À justifier" : "Conforme")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </LedgerTable>
      </div>

      <div className="mt-auto flex flex-col gap-5 pt-6">
        <div className="grid grid-cols-3 gap-6 text-[11px]">
          <div className="flex min-h-[24mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="font-medium text-slate-900">Agent compteur</div>
              <div className="mt-0.5 text-[10px] text-slate-500">Relevé physique</div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-4 text-[9.5px] text-slate-400">
              Date et signature
            </div>
          </div>
          <div className="flex min-h-[24mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="font-medium text-slate-900">Responsable magasin</div>
              <div className="mt-0.5 text-[10px] text-slate-500">Contrôle du dépôt</div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-4 text-[9.5px] text-slate-400">
              Cachet et visa
            </div>
          </div>
          <div className="flex min-h-[24mm] flex-col justify-between border-t border-slate-500 pt-2">
            <div>
              <div className="font-medium text-slate-900">Direction</div>
              <div className="mt-0.5 text-[10px] text-slate-500">Approbation des écarts</div>
            </div>
            <div className="border-b border-dotted border-slate-500 pt-4 text-[9.5px] text-slate-400">
              Visa autorisé
            </div>
          </div>
        </div>
        <AddressBar company={company} />
      </div>
    </PrintPage>
  );
}
