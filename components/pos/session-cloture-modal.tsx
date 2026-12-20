"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
  ThemeIcon,
  Title,
} from "@mantine/core";
import {
  AlertCircle,
  Banknote,
  Calculator,
  CheckCircle,
  Coins,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Lock,
  Printer,
  Receipt,
  Scale,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { cloturerSessionCaisseAction, genererRapportXAction } from "@/app/actions";
import {
  type CaisseSessionRecord,
  type DenominationsComptage,
  type RapportXData,
  type RapportZData,
} from "@/lib/types";
import { formatNumber } from "@/lib/utils";

interface SessionClotureModalProps {
  opened: boolean;
  onClose: () => void;
  session: CaisseSessionRecord;
  onSessionClosed: (rapportZ: RapportZData) => void;
}

export function SessionClotureModal({
  opened,
  onClose,
  session,
  onSessionClosed,
}: SessionClotureModalProps) {
  const [activeTab, setActiveTab] = useState<string | null>("rapport_x");
  const [rapportX, setRapportX] = useState<RapportXData | null>(null);
  const [isLoadingX, setIsLoadingX] = useState(false);

  // Comptage physique de fermeture
  const [comptageDirect, setComptageDirect] = useState<number | string>(0);
  const [useDetailedDenominations, setUseDetailedDenominations] = useState(false);
  const [denominations, setDenominations] = useState<DenominationsComptage>({
    billets200: 0,
    billets100: 0,
    billets50: 0,
    billets20: 0,
    pieces10: 0,
    pieces5: 0,
    pieces2: 0,
    pieces1: 0,
    autre: 0,
  });
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Charger le Rapport X dès l'ouverture
  useEffect(() => {
    if (opened && session?.id) {
      setIsLoadingX(true);
      genererRapportXAction(session.id)
        .then((res) => {
          if (res.success && res.rapport) {
            setRapportX(res.rapport);
            // Pré-remplir le comptage avec le théorique pour faciliter la saisie
            setComptageDirect(res.rapport.theorique_especes_en_caisse);
          }
        })
        .finally(() => setIsLoadingX(false));
    }
  }, [opened, session?.id]);

  // Calcul du total dénominations
  const totalDenominations = useMemo(() => {
    return (
      (denominations.billets200 || 0) * 200 +
      (denominations.billets100 || 0) * 100 +
      (denominations.billets50 || 0) * 50 +
      (denominations.billets20 || 0) * 20 +
      (denominations.pieces10 || 0) * 10 +
      (denominations.pieces5 || 0) * 5 +
      (denominations.pieces2 || 0) * 2 +
      (denominations.pieces1 || 0) * 1 +
      (denominations.autre || 0)
    );
  }, [denominations]);

  const reelComptage = useDetailedDenominations
    ? totalDenominations
    : Math.max(0, Number(comptageDirect) || 0);

  const theorique = rapportX?.theorique_especes_en_caisse ?? session.montant_especes_theorique;
  const ecartCaisse = Math.round((reelComptage - theorique) * 100) / 100;

  const handleCloturerDefinitivement = async () => {
    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const res = await cloturerSessionCaisseAction({
        sessionId: session.id,
        comptageReelEspeces: reelComptage,
        detailsComptageJson: useDetailedDenominations ? JSON.stringify(denominations) : undefined,
        notes,
      });

      if (res.success && res.rapport) {
        onSessionClosed(res.rapport);
        onClose();
        // Ouvrir automatiquement le ticket Z d'impression
        window.open(`/print/pos/rapport-z/${session.id}`, "_blank");
      } else {
        setErrorMsg(res.error || "Échec de la clôture de caisse");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <div>
          <div className="text-[15px] font-semibold tracking-tight text-slate-900">
            Rapport X &amp; Clôture Z
          </div>
          <div className="text-[12px] font-normal text-slate-500">
            {session.numero_session} · {session.branch_name}
          </div>
        </div>
      }
      size={520}
      radius="md"
      centered
      overlayProps={{ backgroundOpacity: 0.42, blur: 2 }}
      styles={{
        content: { backgroundColor: "var(--card)", border: "1px solid var(--border)" },
        header: { backgroundColor: "var(--card)", paddingBottom: 8 },
        body: { backgroundColor: "var(--card)", paddingTop: 4 },
      }}
    >
      <Tabs value={activeTab} onChange={setActiveTab} radius="sm">
        <Tabs.List mb="sm" grow>
          <Tabs.Tab value="rapport_x" fz={12} fw={500} leftSection={<FileText size={14} />}>
            Rapport X
          </Tabs.Tab>
          <Tabs.Tab value="cloture_z" fz={12} fw={500} color="red" leftSection={<Lock size={14} />}>
            Clôture Z
          </Tabs.Tab>
        </Tabs.List>

        {/* TAB 1 : RAPPORT X */}
        <Tabs.Panel value="rapport_x">
          <Stack gap="sm">
            {rapportX && (
              <>
                <SimpleGrid cols={2} spacing="xs">
                  <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                    <div className="text-[11px] font-medium text-slate-500">Fond initial</div>
                    <div className="mt-0.5 text-[16px] font-semibold tabular-nums text-slate-900">
                      {formatNumber(rapportX.fond_initial)} DH
                    </div>
                  </div>

                  <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                    <div className="text-[11px] font-medium text-slate-500">
                      Ventes TTC ({rapportX.nb_tickets})
                    </div>
                    <div className="mt-0.5 text-[16px] font-semibold tabular-nums text-slate-900">
                      {formatNumber(rapportX.total_ventes_ttc)} DH
                    </div>
                  </div>
                </SimpleGrid>

                {/* Répartition par mode de paiement */}
                <Paper p="md" radius="md" withBorder>
                  <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="xs">
                    Ventilation des Recettes de la Session :
                  </Text>
                  <Table verticalSpacing={4} fz="xs">
                    <Table.Tbody>
                      <Table.Tr>
                        <Table.Td>
                          <Group gap={6}>
                            <Banknote size={14} className="text-teal-600" />
                            <Text size="xs" fw={600}>
                              Espèces encaissées
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td ta="right" fw={700}>
                          {formatNumber(rapportX.par_mode_reglement.especes)} DH
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td>
                          <Group gap={6}>
                            <CreditCard size={14} className="text-blue-600" />
                            <Text size="xs" fw={600}>
                              Cartes Bancaires (TPE)
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td ta="right" fw={700}>
                          {formatNumber(rapportX.par_mode_reglement.carte)} DH
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td>
                          <Group gap={6}>
                            <Tag size={14} className="text-purple-600" />
                            <Text size="xs" fw={600}>
                              Bons d&apos;Achat
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td ta="right" fw={700}>
                          {formatNumber(rapportX.par_mode_reglement.bon_achat || 0)} DH
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td>
                          <Group gap={6}>
                            <Receipt size={14} className="text-amber-600" />
                            <Text size="xs" fw={600}>
                              Chèques
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td ta="right" fw={700}>
                          {formatNumber(rapportX.par_mode_reglement.cheque)} DH
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td>
                          <Group gap={6}>
                            <FileSpreadsheet size={14} className="text-indigo-600" />
                            <Text size="xs" fw={600}>
                              Virements
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td ta="right" fw={700}>
                          {formatNumber(rapportX.par_mode_reglement.virement)} DH
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td c="dimmed">Sorties de caisse (Dépenses)</Table.Td>
                        <Table.Td ta="right" c="red.7" fw={700}>
                          - {formatNumber(rapportX.total_sorties)} DH
                        </Table.Td>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Td c="dimmed">Entrées de monnaie (Apports)</Table.Td>
                        <Table.Td ta="right" c="teal.7" fw={700}>
                          + {formatNumber(rapportX.total_entrees)} DH
                        </Table.Td>
                      </Table.Tr>
                    </Table.Tbody>
                  </Table>
                </Paper>

                {/* Théorique Espèces dans le tiroir */}
                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-900 px-3.5 py-2.5 text-white">
                  <div>
                    <div className="text-[11px] font-medium text-slate-300">
                      Espèces théoriques
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      Fond {formatNumber(rapportX.fond_initial)} + Espèces{" "}
                      {formatNumber(rapportX.par_mode_reglement.especes)} − Sorties{" "}
                      {formatNumber(rapportX.total_sorties)}
                    </div>
                  </div>
                  <div className="text-[16px] font-semibold tabular-nums">
                    {formatNumber(rapportX.theorique_especes_en_caisse)} DH
                  </div>
                </div>
              </>
            )}

            <Group justify="space-between" mt="xs">
              <Button variant="default" onClick={onClose}>
                Fermer
              </Button>
              <Button
                color="indigo"
                leftSection={<Printer size={16} />}
                onClick={() => window.print()}
              >
                Imprimer Rapport X
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>

        {/* TAB 2 : CLÔTURE Z DÉFINITIVE */}
        <Tabs.Panel value="cloture_z">
          <Stack gap="sm">
            <p className="text-[12px] text-slate-500">
              Action définitive : verrouille la session et génère le Rapport Z.
            </p>

            {errorMsg && (
              <Alert icon={<AlertCircle size={14} />} color="red" variant="light" radius="sm" p="xs">
                {errorMsg}
              </Alert>
            )}

            {/* Espèces théoriques */}
            <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-3 py-2.5">
              <div>
                <div className="text-[11px] font-medium text-slate-500">Attendu en espèces</div>
                <div className="text-[16px] font-semibold tabular-nums text-slate-900">
                  {formatNumber(theorique)} DH
                </div>
              </div>
              <Button
                size="xs"
                variant="default"
                leftSection={<Calculator size={13} />}
                onClick={() => setUseDetailedDenominations(!useDetailedDenominations)}
              >
                {useDetailedDenominations ? "Saisie directe" : "Détail billets"}
              </Button>
            </div>

            {/* Formulaire de comptage physique */}
            {!useDetailedDenominations ? (
              <div>
                <NumberInput
                  label="Comptage réel"
                  value={comptageDirect}
                  onChange={setComptageDirect}
                  min={0}
                  step={10}
                  size="sm"
                  radius="sm"
                  suffix=" DH"
                  thousandSeparator=" "
                  decimalScale={2}
                  styles={{
                    label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 },
                    input: {
                      height: 38,
                      fontSize: 15,
                      fontWeight: 600,
                      fontVariantNumeric: "tabular-nums",
                      color: "#0f172a",
                    },
                  }}
                />
              </div>
            ) : (
              <Paper p="sm" radius="md" withBorder bg="gray.0">
                <Stack gap="xs">
                  <Group justify="space-between">
                    <Text size="xs" fw={700} c="dark.7">
                      Comptage Détaillé par Coupures :
                    </Text>
                    <Badge size="md" color="teal" variant="filled">
                      Total compté : {formatNumber(totalDenominations)} DH
                    </Badge>
                  </Group>

                  <SimpleGrid cols={2} spacing="xs">
                    <NumberInput
                      size="xs"
                      label="Billets 200 DH"
                      value={denominations.billets200 || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, billets200: Number(v) || 0 }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Billets 100 DH"
                      value={denominations.billets100 || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, billets100: Number(v) || 0 }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Billets 50 DH"
                      value={denominations.billets50 || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, billets50: Number(v) || 0 }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Billets 20 DH"
                      value={denominations.billets20 || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, billets20: Number(v) || 0 }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Pièces 10 DH"
                      value={denominations.pieces10 || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, pieces10: Number(v) || 0 }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Pièces 5 DH"
                      value={denominations.pieces5 || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, pieces5: Number(v) || 0 }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Pièces 1 & 2 DH"
                      value={(denominations.pieces1 || 0) + (denominations.pieces2 || 0) * 2}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({
                          ...prev,
                          pieces1: Number(v) || 0,
                          pieces2: 0,
                        }))
                      }
                    />
                    <NumberInput
                      size="xs"
                      label="Autre monnaie"
                      value={denominations.autre || 0}
                      min={0}
                      onChange={(v) =>
                        setDenominations((prev) => ({ ...prev, autre: Number(v) || 0 }))
                      }
                    />
                  </SimpleGrid>
                </Stack>
              </Paper>
            )}

            {/* CALCUL EN TEMPS RÉEL DE L'ÉCART DE CAISSE */}
            <div
              className={`flex items-center justify-between rounded-md border px-3 py-2 ${
                ecartCaisse === 0
                  ? "border-emerald-200 bg-emerald-50/70"
                  : ecartCaisse > 0
                  ? "border-amber-200 bg-amber-50/70"
                  : "border-red-200 bg-red-50/70"
              }`}
            >
              <div>
                <div className="text-[12px] font-medium text-slate-800">
                  {ecartCaisse === 0
                    ? "Équilibrée"
                    : ecartCaisse > 0
                    ? "Excédent"
                    : "Déficit"}
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Compté {formatNumber(reelComptage)} · Attendu {formatNumber(theorique)} DH
                </div>
              </div>
              <span
                className={`text-[14px] font-semibold tabular-nums ${
                  ecartCaisse === 0
                    ? "text-emerald-700"
                    : ecartCaisse > 0
                    ? "text-amber-700"
                    : "text-red-700"
                }`}
              >
                {ecartCaisse > 0
                  ? `+${formatNumber(ecartCaisse)} DH`
                  : `${formatNumber(ecartCaisse)} DH`}
              </span>
            </div>

            <Textarea
              label="Notes (optionnel)"
              placeholder="Justification si écart..."
              value={notes}
              onChange={(e) => setNotes(e.currentTarget.value)}
              radius="sm"
              size="xs"
              minRows={2}
            />

            <Button
              fullWidth
              size="sm"
              h={36}
              radius="sm"
              color="red"
              leftSection={<Lock size={14} />}
              loading={isSubmitting}
              onClick={handleCloturerDefinitivement}
            >
              Clôturer la session (Rapport Z)
            </Button>
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
