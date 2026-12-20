"use client";

import * as React from "react";
import { saveCompanyAttestationTemplatesAction } from "@/app/actions";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
  Textarea,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  EyeOff,
  FileCheck,
  FilePlus,
  FileText,
  Hash,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";

import {
  ATTESTATION_TYPE_LABELS,
  ATTESTATION_TYPE_TITLES,
  DEFAULT_ATTESTATION_TEMPLATES,
} from "@/lib/constants";
import { getCompanyAttestationConfigs, interpolateTemplate } from "@/lib/attestations";
import { type AttestationTemplateConfigItem, type AttestationTemplatesConfig, type CompanyRecord } from "@/lib/types";

const VARIABLE_CHIPS = [
  { tag: "{{societe}}", label: "Société", icon: Building2 },
  { tag: "{{employe}}", label: "Salarié", icon: User },
  { tag: "{{cnss}}", label: "N° CNSS", icon: Hash },
  { tag: "{{cin}}", label: "N° CIN", icon: Hash },
  { tag: "{{poste}}", label: "Poste", icon: User },
  { tag: "{{date_entree}}", label: "Date d'entrée", icon: Calendar },
  { tag: "{{salaire}}", label: "Salaire", icon: Coins },
  { tag: "{{date_du_jour}}", label: "Date du jour", icon: Clock },
  { tag: "{{ville}}", label: "Ville", icon: Building2 },
];

const SIGNATAIRE_PRESETS = [
  "La Direction Générale",
  "Le Gérant",
  "La Direction des Ressources Humaines",
  "Le Responsable Administratif",
  "Le Chef d'Établissement",
];

const SAMPLE_DATA = {
  societe: "STE OURIDA STATION SARL",
  employe: "Mohammed Benjelloun",
  prenom: "Mohammed",
  nom: "Benjelloun",
  cnss: "5298204",
  cin: "C123456",
  poste: "Chef de Station",
  date_entree: "15/01/2022",
  date_sortie: "31/12/2025",
  salaire: "6 500,00 MAD",
  date_du_jour: new Date().toLocaleDateString("fr-FR"),
  ville: "Sefrou",
};

const DEFAULT_NEW_BODY =
  "Nous soussignés, {{societe}}, attestons par la présente que :\n\n{{employe}}, titulaire du numéro CNSS {{cnss}},\nest employé(e) au sein de notre établissement en qualité de {{poste}} depuis le {{date_entree}}.\n\nLa présente attestation lui est délivrée sur sa demande pour servir et valoir ce que de droit.";

export function AttestationTemplateEditor({
  initialValues,
}: {
  initialValues: Partial<CompanyRecord>;
}) {
  const initialConfigs = React.useMemo(() => {
    return getCompanyAttestationConfigs(initialValues);
  }, [initialValues]);

  const [configs, setConfigs] = React.useState<AttestationTemplatesConfig>(initialConfigs);
  const [activeTab, setActiveTab] = React.useState<string>(() => {
    const keys = Object.keys(initialConfigs);
    return keys[0] || "simple";
  });
  const [savedSuccess, setSavedSuccess] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [newModalOpened, { open: openNewModal, close: closeNewModal }] = useDisclosure(false);

  // New model form state
  const [newModelName, setNewModelName] = React.useState("");
  const [newModelTitle, setNewModelTitle] = React.useState("");

  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Filter out any models marked as deleted
  const visibleEntries = Object.entries(configs).filter(
    ([_, item]) => !(item as any)._deleted
  );
  const modelKeys = visibleEntries.map(([key]) => key);

  // Ensure activeTab is valid
  React.useEffect(() => {
    if (modelKeys.length > 0 && !modelKeys.includes(activeTab)) {
      setActiveTab(modelKeys[0]);
    }
  }, [modelKeys, activeTab]);

  const currentModel = configs[activeTab] || {
    id: activeTab,
    name: ATTESTATION_TYPE_LABELS[activeTab] || activeTab,
    title: ATTESTATION_TYPE_TITLES[activeTab] || "ATTESTATION",
    objet: "",
    body: DEFAULT_ATTESTATION_TEMPLATES[activeTab] || "",
    signataire: "La Direction Générale",
    active: true,
  };

  const updateCurrentModel = (patch: Partial<AttestationTemplateConfigItem>) => {
    setSavedSuccess(false);
    setConfigs((prev) => ({
      ...prev,
      [activeTab]: {
        ...currentModel,
        ...patch,
      },
    }));
  };

  const handleInsertTag = (tag: string) => {
    const el = textareaRef.current;
    if (!el) {
      updateCurrentModel({ body: (currentModel.body || "") + " " + tag });
      return;
    }
    const start = el.selectionStart ?? currentModel.body.length;
    const end = el.selectionEnd ?? currentModel.body.length;
    const current = currentModel.body || "";
    const next = current.substring(0, start) + tag + current.substring(end);
    updateCurrentModel({ body: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  const handleResetCurrent = () => {
    const defaultBody = DEFAULT_ATTESTATION_TEMPLATES[activeTab] || DEFAULT_NEW_BODY;
    const defaultTitle = ATTESTATION_TYPE_TITLES[activeTab] || "ATTESTATION";
    const defaultName = ATTESTATION_TYPE_LABELS[activeTab] || activeTab;
    updateCurrentModel({
      name: defaultName,
      title: defaultTitle,
      objet: "",
      body: defaultBody,
      signataire: "La Direction Générale",
      active: true,
    });
  };

  const handleToggleActive = (checked: boolean) => {
    updateCurrentModel({ active: checked });
  };

  const handleDeleteModel = (keyToDelete: string) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer ce modèle (${configs[keyToDelete]?.name || keyToDelete}) ?`)) {
      return;
    }
    setSavedSuccess(false);
    setConfigs((prev) => {
      const next = { ...prev };
      if (keyToDelete in DEFAULT_ATTESTATION_TEMPLATES) {
        // Mark default model as deleted so it can be restored if needed
        next[keyToDelete] = {
          ...next[keyToDelete],
          _deleted: true,
        } as any;
      } else {
        delete next[keyToDelete];
      }
      return next;
    });

    const remaining = modelKeys.filter((k) => k !== keyToDelete);
    if (remaining.length > 0) {
      setActiveTab(remaining[0]);
    }
  };

  const handleCreateNewModel = () => {
    const name = newModelName.trim();
    if (!name) return;

    const slug = `modele-${Date.now().toString(36)}`;
    const title = newModelTitle.trim().toUpperCase() || name.toUpperCase();

    setConfigs((prev) => ({
      ...prev,
      [slug]: {
        id: slug,
        name,
        title,
        objet: "",
        body: DEFAULT_NEW_BODY,
        signataire: "La Direction Générale",
        active: true,
        isCustom: true,
      },
    }));

    setNewModelName("");
    setNewModelTitle("");
    setActiveTab(slug);
    closeNewModal();
    setSavedSuccess(false);
  };

  // Preview interpolation
  const previewText = interpolateTemplate(currentModel.body || "", {
    ...SAMPLE_DATA,
    societe: initialValues.name || SAMPLE_DATA.societe,
  });

  const activeCount = visibleEntries.filter(([_, item]) => item.active !== false).length;

  return (
    <div className="haloui-card p-5">
      {/* Modal for adding a new custom model */}
      <Modal
        opened={newModalOpened}
        onClose={closeNewModal}
        centered
        size={420}
        radius="md"
        overlayProps={{ backgroundOpacity: 0.42, blur: 2 }}
        styles={{
          content: { backgroundColor: "var(--card)", border: "1px solid var(--border)" },
          header: { backgroundColor: "var(--card)", paddingBottom: 8 },
          body: { backgroundColor: "var(--card)", paddingTop: 4 },
        }}
        title={
          <div className="text-[15px] font-semibold tracking-tight text-slate-900">
            Nouveau modèle d&apos;attestation
          </div>
        }
      >
        <Stack gap="sm">
          <TextInput
            label="Nom du modèle"
            placeholder="Ex : Attestation de fin de stage PFE"
            value={newModelName}
            onChange={(e) => setNewModelName(e.target.value)}
            size="sm"
            radius="sm"
            required
            autoFocus
          />
          <TextInput
            label="Titre officiel imprimé"
            placeholder="Ex : ATTESTATION DE STAGE"
            value={newModelTitle}
            onChange={(e) => setNewModelTitle(e.target.value)}
            size="sm"
            radius="sm"
          />
          <Group justify="flex-end" mt="sm" gap="xs">
            <Button variant="default" size="sm" radius="sm" onClick={closeNewModal}>
              Annuler
            </Button>
            <Button
              color="brand"
              size="sm"
              radius="sm"
              onClick={handleCreateNewModel}
              disabled={!newModelName.trim()}
              leftSection={<Plus size={14} />}
            >
              Créer le modèle
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Main Form enclosing save action */}
      <form
        action={async (formData) => {
          startTransition(async () => {
            await saveCompanyAttestationTemplatesAction(formData);
            setSavedSuccess(true);
            setTimeout(() => setSavedSuccess(false), 4000);
          });
        }}
      >
        <input type="hidden" name="company_id" value={initialValues.id || 1} />
        <input
          type="hidden"
          name="attestation_templates_json"
          value={JSON.stringify(configs)}
        />

        <Stack gap="md">
          {/* Header Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                  Modèles d&apos;attestations
                </h3>
                <span className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-strong)] tabular-nums">
                  {visibleEntries.length} modèles · {activeCount} actifs
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                Personnalisez les modèles mis à disposition des collaborateurs.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="default"
                size="sm"
                radius="sm"
                leftSection={<Plus size={14} />}
                onClick={openNewModal}
              >
                Nouveau modèle
              </Button>

              <Button
                type="submit"
                color="brand"
                size="sm"
                radius="sm"
                loading={isPending}
                leftSection={savedSuccess ? <CheckCircle2 size={14} /> : <Save size={14} />}
              >
                {savedSuccess ? "Enregistré" : "Enregistrer"}
              </Button>
            </div>
          </div>

          {/* Model Selection Pills */}
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2">
            {visibleEntries.map(([key, item]) => {
              const isActive = item.active !== false;
              const selected = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`motion-press inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-strong)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
                  } ${isActive ? "" : "opacity-60"}`}
                >
                  <span>{item.name || item.title || key}</span>
                  {!isActive ? (
                    <span className="text-[10px] opacity-75">(masqué)</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Editor Workspace for Currently Selected Model */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
            {/* Model Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
              <Switch
                checked={currentModel.active !== false}
                onChange={(e) => handleToggleActive(e.currentTarget.checked)}
                color="dark"
                size="sm"
                label={
                  <span className="text-[12.5px] font-medium text-[var(--foreground)]">
                    {currentModel.active !== false
                      ? "Modèle actif (visible)"
                      : "Modèle désactivé (masqué)"}
                  </span>
                }
              />

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="default"
                  size="xs"
                  radius="sm"
                  leftSection={<RotateCcw size={12} />}
                  onClick={handleResetCurrent}
                >
                  Rétablir
                </Button>

                <Button
                  type="button"
                  variant="subtle"
                  color="red"
                  size="xs"
                  radius="sm"
                  leftSection={<Trash2 size={12} />}
                  onClick={() => handleDeleteModel(activeTab)}
                >
                  Supprimer
                </Button>
              </div>
            </div>

            {/* Form & Simulation Grid */}
            <div className="mt-4 grid min-w-0 gap-5 lg:grid-cols-2">
              {/* Left Column: Model Configuration */}
              <div className="min-w-0 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextInput
                    label="Nom du modèle"
                    value={currentModel.name || ""}
                    onChange={(e) => updateCurrentModel({ name: e.target.value })}
                    placeholder="Ex : Attestation de travail"
                    size="sm"
                    radius="sm"
                    styles={{ label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 } }}
                  />
                  <TextInput
                    label="Titre imprimé"
                    value={currentModel.title}
                    onChange={(e) => updateCurrentModel({ title: e.target.value })}
                    placeholder="Ex : ATTESTATION DE TRAVAIL"
                    size="sm"
                    radius="sm"
                    styles={{ label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 } }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextInput
                    label="Objet (optionnel)"
                    value={currentModel.objet || ""}
                    onChange={(e) => updateCurrentModel({ objet: e.target.value })}
                    placeholder="Ex : Demande de visa"
                    size="sm"
                    radius="sm"
                    styles={{ label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 } }}
                  />
                  <Select
                    label="Signataire par défaut"
                    data={SIGNATAIRE_PRESETS}
                    value={currentModel.signataire || "La Direction Générale"}
                    onChange={(val) => updateCurrentModel({ signataire: val || "La Direction Générale" })}
                    size="sm"
                    radius="sm"
                    searchable
                    styles={{ label: { fontSize: 12, fontWeight: 500, color: "#334155", marginBottom: 4 } }}
                  />
                </div>

                {/* Variable insertion buttons */}
                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-[var(--muted)]">
                    Insérer une balise au curseur
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {VARIABLE_CHIPS.map((chip) => {
                      const Icon = chip.icon;
                      return (
                        <button
                          key={chip.tag}
                          type="button"
                          onClick={() => handleInsertTag(chip.tag)}
                          className="motion-press inline-flex h-6 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 text-[11px] font-medium text-[var(--muted-strong)] transition hover:border-[var(--border-strong)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                        >
                          <Icon size={11} />
                          <span>{chip.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Template Body */}
                <div className="space-y-1.5">
                  <div className="text-[12px] font-medium text-slate-700">
                    Corps du texte
                  </div>
                  <Textarea
                    ref={textareaRef}
                    value={currentModel.body}
                    onChange={(e) => updateCurrentModel({ body: e.target.value })}
                    minRows={8}
                    maxRows={16}
                    autosize
                    radius="sm"
                    styles={{
                      input: {
                        fontSize: 13,
                        lineHeight: 1.6,
                      },
                    }}
                  />
                </div>
              </div>

              {/* Right Column: Faithful Real-Time A4 Simulation Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[var(--muted)]">
                    Aperçu simulé
                  </span>
                  <span className="rounded border border-[var(--border)] bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--muted)]">
                    A4
                  </span>
                </div>

                <div className="flex min-h-[360px] flex-col justify-between rounded-lg border border-[var(--border)] bg-white p-6 text-[12px] leading-[1.65] text-slate-800 shadow-[var(--shadow-sm)]">
                  <div>
                    <div className="mb-4 border-b border-slate-200 pb-2.5 text-center">
                      <div className="text-[11.5px] font-semibold uppercase tracking-wide text-slate-900">
                        {initialValues.name || "STE OURIDA STATION SARL"}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500">
                        {initialValues.address || "Ourida 4, Station Les Cerises, Sefrou"}
                      </div>
                    </div>

                    <div className="mb-4 text-right text-[11px] text-slate-500 tabular-nums">
                      Sefrou, le {SAMPLE_DATA.date_du_jour}
                    </div>

                    <div className="my-4 text-center">
                      <span className="inline-block border-b border-slate-900 pb-0.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-slate-900">
                        {currentModel.title || "ATTESTATION DE TRAVAIL"}
                      </span>
                    </div>

                    {currentModel.objet ? (
                      <div className="mb-3 text-[11.5px] italic text-slate-600">
                        {currentModel.objet}
                      </div>
                    ) : null}

                    <div className="whitespace-pre-line text-justify text-[12px] text-slate-700">
                      {previewText}
                    </div>
                  </div>

                  <div className="mt-8 flex justify-end">
                    <div className="w-44 rounded-md border border-dashed border-slate-300 bg-slate-50/70 p-2.5 text-center">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                        {currentModel.signataire || "La Direction Générale"}
                      </div>
                      <div className="flex h-10 items-center justify-center text-[10px] text-slate-400">
                        Signature et cachet
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Stack>
      </form>
    </div>
  );
}
