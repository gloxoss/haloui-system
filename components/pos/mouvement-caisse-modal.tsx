"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
} from "@mantine/core";
import { ArrowDownLeft, ArrowUpRight, DollarSign, ShieldAlert } from "lucide-react";
import { enregistrerMouvementCaisseAction } from "@/app/actions";
import { type CaisseMouvementRecord, type CaisseMouvementType } from "@/lib/types";

interface MouvementCaisseModalProps {
  opened: boolean;
  onClose: () => void;
  sessionId: number;
  branchId: number;
  onMouvementEnregistre: (mouvement: CaisseMouvementRecord) => void;
}

export function MouvementCaisseModal({
  opened,
  onClose,
  sessionId,
  branchId,
  onMouvementEnregistre,
}: MouvementCaisseModalProps) {
  const [type, setType] = useState<CaisseMouvementType>("sortie");
  const [montant, setMontant] = useState<number | string>(50);
  const [motif, setMotif] = useState("");
  const [beneficiaire, setBeneficiaire] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const motifsCourantsSortie = [
    "Achat pain / viennoiseries café",
    "Fournitures bureau urgentes",
    "Pourboire / Coursier livraison",
    "Carburant dépannage",
    "Nettoyage / Entretien",
  ];

  const motifsCourantsEntree = [
    "Apport de monnaie (Change)",
    "Régularisation fond de caisse",
    "Remboursement avance",
  ];

  const handleSubmit = async () => {
    setErrorMsg("");
    const num = Number(montant);
    if (!num || num <= 0) {
      setErrorMsg("Le montant doit être supérieur à 0 DH.");
      return;
    }
    if (!motif.trim()) {
      setErrorMsg("Veuillez renseigner un motif pour ce mouvement.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await enregistrerMouvementCaisseAction({
        sessionId,
        branchId,
        type,
        montant: num,
        motif: motif.trim(),
        beneficiaire: beneficiaire.trim(),
      });

      if (res.success && res.mouvement) {
        onMouvementEnregistre(res.mouvement);
        onClose();
        setMotif("");
        setBeneficiaire("");
        setMontant(50);
      } else {
        setErrorMsg(res.error || "Erreur lors de l'enregistrement du mouvement");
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
            Mouvement de caisse
          </div>
          <div className="text-[12px] font-normal text-slate-500">
            Entrée ou sortie de tiroir
          </div>
        </div>
      }
      size={400}
      radius="md"
      centered
      overlayProps={{ backgroundOpacity: 0.42, blur: 2 }}
      styles={{
        content: { backgroundColor: "var(--card)", border: "1px solid var(--border)" },
        header: { backgroundColor: "var(--card)", paddingBottom: 8 },
        body: { backgroundColor: "var(--card)", paddingTop: 4 },
      }}
    >
      <Stack gap="sm">
        {errorMsg && (
          <Alert icon={<ShieldAlert size={14} />} color="red" variant="light" radius="sm" p="xs">
            {errorMsg}
          </Alert>
        )}

        <SegmentedControl
          fullWidth
          size="xs"
          radius="sm"
          value={type}
          onChange={(v) => setType(v as CaisseMouvementType)}
          data={[
            { label: "Sortie (Dépense)", value: "sortie" },
            { label: "Entrée (Apport)", value: "entree" },
          ]}
          color={type === "sortie" ? "red" : "dark"}
        />

        <NumberInput
          label="Montant"
          value={montant}
          onChange={setMontant}
          min={1}
          size="sm"
          radius="sm"
          suffix=" DH"
          thousandSeparator=" "
          decimalScale={2}
          styles={{
            label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 },
            input: { height: 38, fontSize: 15, fontWeight: 600, fontVariantNumeric: "tabular-nums" },
          }}
        />

        <div>
          <Text size="xs" fw={600} mb={6} c="dimmed">
            Motifs fréquents :
          </Text>
          <Group gap={6}>
            {(type === "sortie" ? motifsCourantsSortie : motifsCourantsEntree).map((m) => (
              <Button
                key={m}
                size="compact-xs"
                variant={motif === m ? "filled" : "light"}
                color={type === "sortie" ? "red" : "teal"}
                onClick={() => setMotif(m)}
              >
                {m}
              </Button>
            ))}
          </Group>
        </div>

        <TextInput
          label="Motif du mouvement"
          placeholder="Ex: Achat consommables, appoint pièces..."
          value={motif}
          onChange={(e) => setMotif(e.currentTarget.value)}
          radius="sm"
          size="sm"
          required
        />

        <TextInput
          label="Bénéficiaire ou émetteur (optionnel)"
          placeholder="Ex: Nom du coursier, magasin..."
          value={beneficiaire}
          onChange={(e) => setBeneficiaire(e.currentTarget.value)}
          radius="md"
          size="sm"
        />

        <Button
          fullWidth
          size="sm"
          radius="sm"
          h={36}
          color={type === "sortie" ? "red" : "brand"}
          loading={isSubmitting}
          onClick={handleSubmit}
          mt={4}
        >
          Enregistrer la {type === "sortie" ? "sortie" : "entrée"}
        </Button>
      </Stack>
    </Modal>
  );
}
