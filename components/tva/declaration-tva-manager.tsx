"use client";

import { useState } from "react";
import { AlertCircle, Check, FileCheck2, Printer, RefreshCw, Send } from "lucide-react";

import {
  calculerDeclarationTVAAction,
  changerStatutDeclarationTVAAction,
  enregistrerDeclarationTVAAction,
} from "@/app/actions";
import { EmptyState, KpiTile, Panel, StatusPill } from "@/components/app-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TD, TH, THead, TR, Table } from "@/components/ui/table";
import {
  type TVADeclarationRecord,
  type TVADeclarationStatut,
  type TVARegime,
} from "@/lib/types";

type Props = {
  initialCalcul: any;
  declarations: TVADeclarationRecord[];
  currentPeriode: string;
};

function fmtMad(val: number) {
  return `${Number(val || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`;
}

export function DeclarationTVAManager({
  initialCalcul,
  declarations: initialDeclarations,
  currentPeriode,
}: Props) {
  const [periode, setPeriode] = useState<string>(currentPeriode);
  const [regime, setRegime] = useState<TVARegime>("encaissement");
  const [calcul, setCalcul] = useState(initialCalcul);
  const [declarations, setDeclarations] = useState<TVADeclarationRecord[]>(initialDeclarations);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [teledeclareModalId, setTeledeclareModalId] = useState<number | null>(null);
  const [refTelepaiement, setRefTelepaiement] = useState<string>("");

  const handleCalculer = async () => {
    setLoading(true);
    setMsg(null);
    try {
      const res = await calculerDeclarationTVAAction(periode, regime);
      if (res.success && res.calcul) {
        setCalcul(res.calcul);
        setMsg({ type: "success", text: "Données fiscales recalculées avec succès." });
      } else {
        setMsg({ type: "error", text: res.error || "Erreur de calcul." });
      }
    } catch (err: any) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleEnregistrer = async (statut: TVADeclarationStatut = "validee") => {
    setSaving(true);
    setMsg(null);
    try {
      const res = await enregistrerDeclarationTVAAction({
        periodeCode: periode,
        regime,
        statut,
      });

      if (res.success && res.declaration) {
        setDeclarations([
          res.declaration,
          ...declarations.filter((d) => d.periode_code !== res.declaration.periode_code),
        ]);
        setMsg({
          type: "success",
          text: `Déclaration ${periode} enregistrée (${statut}).`,
        });
      } else {
        setMsg({ type: "error", text: res.error || "Erreur d'enregistrement." });
      }
    } catch (err: any) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleChangerStatut = async (id: number, statut: TVADeclarationStatut, ref?: string) => {
    try {
      const res = await changerStatutDeclarationTVAAction(id, statut, ref);
      if (res.success && res.declaration) {
        setDeclarations(declarations.map((d) => (d.id === id ? res.declaration : d)));
        setTeledeclareModalId(null);
        setRefTelepaiement("");
        setMsg({ type: "success", text: "Statut fiscal mis à jour." });
      }
    } catch (err: any) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const totalDeductible = Number(calcul.tva_deductible_total || 0) + Number(calcul.credit_tva_precedent || 0);
  const netIsDue = Number(calcul.tva_nette_due || 0) > 0;
  const netAmount = netIsDue ? calcul.tva_nette_due : calcul.credit_tva_a_reporter;

  const collecteeRows = [
    { rate: "20%", label: "Taux normal (marchandises, prestations)", value: calcul.tva_collectee_20 },
    { rate: "14%", label: "Transport de marchandises, énergie MT", value: calcul.tva_collectee_14 },
    { rate: "10%", label: "Restauration, hôtellerie, banque", value: calcul.tva_collectee_10 },
    { rate: "7%", label: "Eau, électricité BT, produits de base", value: calcul.tva_collectee_7 },
  ];

  const deductibleRows = [
    { rate: "20%", label: "Fournitures, achats stock, honoraires", value: calcul.tva_deductible_20 },
    { rate: "14%", label: "Fret, carburant véhicules utilitaires", value: calcul.tva_deductible_14 },
    { rate: "10%", label: "Frais de déplacement et missions", value: calcul.tva_deductible_10 },
    { rate: "7%", label: "Factures d'eau & électricité locaux", value: calcul.tva_deductible_7 },
  ];

  return (
    <div className="motion-enter grid gap-4">
      <PageHeading
        title="Déclaration de TVA"
        description="Ventilation par taux (20%, 14%, 10%, 7%) et rapprochement SIMPL-TVA Maroc."
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Imprimer l'état DGI
            </Button>
            <Button variant="primary" onClick={() => handleEnregistrer("validee")} disabled={saving}>
              {saving ? "Sauvegarde..." : "Valider la déclaration"}
            </Button>
          </>
        }
      />

      {/* Period & Regime Bar */}
      <section className="haloui-card flex flex-wrap items-end justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1">
            <span className="text-[11.5px] font-medium text-[var(--muted-strong)]">
              Période fiscale
            </span>
            <Input
              type="month"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="w-[168px] tabular-nums-lining"
            />
          </div>

          <div className="grid gap-1">
            <span className="text-[11.5px] font-medium text-[var(--muted-strong)]">
              Régime d'imposition
            </span>
            <Select value={regime} onValueChange={(v) => setRegime(v as TVARegime)}>
              <SelectTrigger className="w-[260px]">
                <SelectValue placeholder="Régime">
                  {regime === "encaissement"
                    ? "Régime de l'encaissement (standard)"
                    : "Régime des débits (facturation)"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="encaissement">Régime de l'encaissement (standard)</SelectItem>
                <SelectItem value="debit">Régime des débits (facturation)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button variant="secondary" onClick={handleCalculer} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
            {loading ? "Calcul..." : "Recalculer"}
          </Button>
        </div>
      </section>

      {msg ? (
        <div
          className={`flex items-center gap-2 rounded-[8px] border px-3.5 py-2.5 text-[12.5px] font-medium ${
            msg.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {msg.type === "success" ? (
            <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
          )}
          <span>{msg.text}</span>
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <KpiTile
          variant="featured"
          label={netIsDue ? "TVA nette due (à payer)" : "Crédit de TVA à reporter"}
          value={fmtMad(netAmount)}
          meta={
            netIsDue
              ? "À télérégler avant le 20 du mois suivant"
              : "Reportable sur la prochaine déclaration"
          }
        />
        <KpiTile
          label="TVA collectée (ventes)"
          value={fmtMad(calcul.tva_collectee_total)}
          meta="Factures clients & caisse"
        />
        <KpiTile
          label="TVA déductible (achats)"
          value={fmtMad(totalDeductible)}
          meta={`Achats ${fmtMad(calcul.tva_deductible_total)} · Crédit antérieur ${fmtMad(calcul.credit_tva_precedent)}`}
        />
      </div>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title="Cadre A · TVA collectée (ventes)"
          subtitle="Ventilation légale par taux"
          contentClassName="p-0"
        >
          <Table minWidth={380}>
            <THead>
              <tr>
                <TH>Taux</TH>
                <TH>Nature</TH>
                <TH className="text-end">Montant</TH>
              </tr>
            </THead>
            <tbody>
              {collecteeRows.map((row) => (
                <TR key={row.rate}>
                  <TD className="font-semibold">{row.rate}</TD>
                  <TD className="text-[12px] text-[var(--muted)]">{row.label}</TD>
                  <TD className="text-end font-medium">{fmtMad(row.value)}</TD>
                </TR>
              ))}
              <tr className="border-t border-[var(--border)] bg-[var(--surface-soft)] font-semibold">
                <TD colSpan={2}>Total TVA collectée</TD>
                <TD className="text-end">{fmtMad(calcul.tva_collectee_total)}</TD>
              </tr>
            </tbody>
          </Table>
        </Panel>

        <Panel
          title="Cadre B · TVA déductible (achats & frais)"
          subtitle="Inclut le crédit reportable de la période antérieure"
          contentClassName="p-0"
        >
          <Table minWidth={380}>
            <THead>
              <tr>
                <TH>Taux</TH>
                <TH>Nature</TH>
                <TH className="text-end">Montant</TH>
              </tr>
            </THead>
            <tbody>
              {deductibleRows.map((row) => (
                <TR key={row.rate}>
                  <TD className="font-semibold">{row.rate}</TD>
                  <TD className="text-[12px] text-[var(--muted)]">{row.label}</TD>
                  <TD className="text-end font-medium">{fmtMad(row.value)}</TD>
                </TR>
              ))}
              <TR>
                <TD colSpan={2} className="text-[12px] font-medium text-[var(--muted-strong)]">
                  Crédit de TVA antérieur
                </TD>
                <TD className="text-end font-medium">{fmtMad(calcul.credit_tva_precedent)}</TD>
              </TR>
              <tr className="border-t border-[var(--border)] bg-[var(--surface-soft)] font-semibold">
                <TD colSpan={2}>Total déductions fiscales</TD>
                <TD className="text-end">{fmtMad(totalDeductible)}</TD>
              </tr>
            </tbody>
          </Table>
        </Panel>
      </div>

      {/* Declarations History */}
      <Panel
        title="Historique des déclarations DGI"
        subtitle={`${declarations.length} ${declarations.length > 1 ? "périodes archivées" : "période archivée"}`}
        contentClassName={declarations.length === 0 ? undefined : "p-0"}
      >
        {declarations.length === 0 ? (
          <EmptyState
            icon={<FileCheck2 className="h-4 w-4" strokeWidth={1.75} />}
            title="Aucune déclaration archivée"
            description="Validez votre première période pour constituer l'historique fiscal."
          />
        ) : (
          <Table minWidth={720}>
            <THead>
              <tr>
                <TH>Période</TH>
                <TH>Date</TH>
                <TH className="text-end">Collectée</TH>
                <TH className="text-end">Déductible</TH>
                <TH className="text-end">Nette due</TH>
                <TH className="text-end">Crédit reporté</TH>
                <TH>Statut</TH>
                <TH className="text-end">Action</TH>
              </tr>
            </THead>
            <tbody>
              {declarations.map((d) => (
                <TR key={d.id}>
                  <TD className="font-medium">{d.periode_code}</TD>
                  <TD className="text-[12px] text-[var(--muted)]">{d.date_declaration || "—"}</TD>
                  <TD className="text-end">{fmtMad(d.tva_collectee_total)}</TD>
                  <TD className="text-end">{fmtMad(d.tva_deductible_total)}</TD>
                  <TD className="text-end font-medium text-[var(--danger)]">
                    {d.tva_nette_due > 0 ? fmtMad(d.tva_nette_due) : "—"}
                  </TD>
                  <TD className="text-end font-medium text-emerald-700">
                    {d.credit_tva_a_reporter > 0 ? fmtMad(d.credit_tva_a_reporter) : "—"}
                  </TD>
                  <TD>
                    {d.statut === "validee" ? <StatusPill label="Validée" tone="info" /> : null}
                    {d.statut === "teledeclaree" ? (
                      <StatusPill label="Télédéclarée" tone="warning" />
                    ) : null}
                    {d.statut === "payee" ? <StatusPill label="Payée" tone="success" /> : null}
                  </TD>
                  <TD className="text-end">
                    {d.statut === "validee" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setTeledeclareModalId(d.id);
                          setRefTelepaiement("");
                        }}
                      >
                        <Send className="h-3 w-3" strokeWidth={1.75} />
                        Télédéclarer
                      </Button>
                    ) : d.statut === "teledeclaree" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleChangerStatut(d.id, "payee")}
                      >
                        Marquer payée
                      </Button>
                    ) : (
                      <span className="text-[11.5px] text-[var(--muted)]">Clôturée</span>
                    )}
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>

      {/* Opaque Radix Dialog: Télédéclaration */}
      <Dialog
        open={teledeclareModalId !== null}
        onOpenChange={(open) => !open && setTeledeclareModalId(null)}
      >
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Confirmation télédéclaration</DialogTitle>
            <DialogDescription>
              Saisissez le n° de récépissé électronique fourni par le portail SIMPL-TVA.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field label="N° récépissé / référence télé-règlement">
              <Input
                value={refTelepaiement}
                onChange={(e) => setRefTelepaiement(e.target.value)}
                placeholder="Ex : DGI-TVA-2026-987654"
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setTeledeclareModalId(null)}>
              Annuler
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                teledeclareModalId !== null &&
                handleChangerStatut(teledeclareModalId, "teledeclaree", refTelepaiement)
              }
            >
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
