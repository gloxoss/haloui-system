"use client";

import * as React from "react";
import { createAttestationAction } from "@/app/actions";
import { PageHeading } from "@/components/page-heading";
import { AppDateInput } from "@/components/ui/app-date-input";
import {
  buildAttestationContent,
  extractCityFromAddress,
  getAttestationModelConfig,
  getCompanyAttestationConfigs,
} from "@/lib/attestations";
import { ATTESTATION_TYPE_LABELS, ATTESTATION_TYPE_TITLES } from "@/lib/constants";
import { useTranslation } from "@/lib/i18n";
import { type CompanyRecord, type EmployeeRecord } from "@/lib/types";
import { formatDate, todayIso } from "@/lib/utils";
import {
  Accordion,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  ThemeIcon,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  Building2,
  Calendar,
  CheckCircle2,
  FileCheck,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";

const ATTESTATION_TYPE_LABELS_AR: Record<string, string> = {
  simple: "شهادة عمل عادية",
  "avec-salaire": "شهادة عمل مع تحديد الراتب",
  visa: "شهادة عمل لطلب التأشيرة (Visa)",
  banque: "شهادة عمل للملف البنكي",
  stage: "شهادة تدريب (Stage)",
  "certificat-travail": "شهادة نهاية الخدمة (Certificat)",
  "ordre-mission": "أمر بمهمة عمل (Mission)",
  conge: "قرار إجازة سنوية (Congé)",
  recommandation: "رسالة تزكية وتوصية",
  custom: "وثيقة مخصصة (نموذج حر)",
};

const SIGNATAIRE_PRESETS = [
  "La Direction Générale",
  "La Direction des Ressources Humaines",
  "Le Gérant",
  "Le Responsable Administratif",
  "Le Chef d'Établissement",
];

export function AttestationPreview({
  employees,
  company,
  initialType = "simple",
}: {
  employees: EmployeeRecord[];
  company: CompanyRecord;
  initialType?: string;
}) {
  const { t, locale } = useTranslation();
  const defaultCity = React.useMemo(() => extractCityFromAddress(company?.address), [company?.address]);

  const [employeeId, setEmployeeId] = React.useState<string>(() => String(employees[0]?.id ?? ""));
  const [type, setType] = React.useState<string>(initialType);
  const [date, setDate] = React.useState(todayIso());
  const [ville, setVille] = React.useState(defaultCity);

  // Load configured model from company settings
  const modelConfig = React.useMemo(() => {
    return getAttestationModelConfig(type, company);
  }, [type, company]);

  const [title, setTitle] = React.useState(modelConfig.title);
  const [objet, setObjet] = React.useState(modelConfig.objet || "");
  const [signataire, setSignataire] = React.useState(modelConfig.signataire || "La Direction Générale");
  const [customBody, setCustomBody] = React.useState<string | null>(null);

  // Sync when template type changes
  React.useEffect(() => {
    setTitle(modelConfig.title);
    setObjet(modelConfig.objet || "");
    setSignataire(modelConfig.signataire || "La Direction Générale");
    setCustomBody(null); // reset one-off customization
  }, [modelConfig]);

  const currentEmployee = React.useMemo(() => {
    return employees.find((item) => String(item.id) === employeeId);
  }, [employees, employeeId]);

  // Auto-generate interpolated body text using admin configured master template
  const defaultInterpolatedBody = React.useMemo(() => {
    if (!currentEmployee) return "";
    return buildAttestationContent(currentEmployee, type, company, {
      referenceDate: date,
      ville,
    });
  }, [currentEmployee, type, company, date, ville]);

  const activeBodyText = customBody !== null ? customBody : defaultInterpolatedBody;

  const employeeOptions = React.useMemo(() => {
    return employees.map((emp) => ({
      value: String(emp.id),
      label: `${emp.nom} ${emp.prenom}${emp.cnss ? ` (CNSS: ${emp.cnss})` : ""}`,
    }));
  }, [employees]);

  const allConfigs = React.useMemo(() => {
    return getCompanyAttestationConfigs(company);
  }, [company]);

  const activeConfigs = React.useMemo(() => {
    return Object.entries(allConfigs).filter(([_, item]) => item.active !== false);
  }, [allConfigs]);

  // If initial or current type is deactivated, select the first active template
  React.useEffect(() => {
    if (activeConfigs.length > 0 && !activeConfigs.some(([key]) => key === type)) {
      setType(activeConfigs[0][0]);
    }
  }, [activeConfigs, type]);

  const modelOptions = React.useMemo(() => {
    return activeConfigs.map(([key, item]) => {
      const arabicLabel = ATTESTATION_TYPE_LABELS_AR[key];
      const label = locale === "ar" && arabicLabel ? arabicLabel : (item.name || item.title || key);
      return {
        value: key,
        label,
      };
    });
  }, [activeConfigs, locale]);

  return (
    <div className="space-y-4">
      <PageHeading
        title="Générateur d'attestations"
        description="Émission et impression d'attestations pour vos collaborateurs."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.15fr]">
        {/* Left Column: Client generator controls */}
        <div className="haloui-card motion-enter p-5">
          <form action={createAttestationAction} className="space-y-4">
            <input type="hidden" name="employee_id" value={employeeId} />
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="title" value={title} />
            <input type="hidden" name="objet" value={objet} />
            <input type="hidden" name="ville" value={ville} />
            <input type="hidden" name="signataire" value={signataire} />
            <input type="hidden" name="custom_body" value={activeBodyText} />

            {/* Step 1: Employee selection */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[12px] font-medium text-[var(--foreground)]">
                  Salarié bénéficiaire
                </label>
                {currentEmployee?.cnss ? (
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-strong)] tabular-nums">
                    CNSS {currentEmployee.cnss}
                  </span>
                ) : null}
              </div>
              <Select
                data={employeeOptions}
                value={employeeId}
                onChange={(val) => setEmployeeId(val ?? "")}
                placeholder="Sélectionnez un salarié..."
                searchable
                nothingFoundMessage="Aucun employé trouvé"
                leftSection={<User size={15} className="text-slate-400" />}
                size="sm"
                radius="sm"
              />
            </div>

            {/* Step 2: Model selection */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[12px] font-medium text-[var(--foreground)]">
                  Type de document
                </label>
                <span className="text-[11px] font-medium text-[var(--muted)]">
                  Modèle officiel
                </span>
              </div>
              <Select
                data={modelOptions}
                value={type}
                onChange={(val) => setType(val ?? "simple")}
                leftSection={<FileText size={15} className="text-slate-400" />}
                size="sm"
                radius="sm"
              />
            </div>

            {/* Step 3: Quick document parameters */}
            <div className="space-y-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3.5">
              <div className="text-[11.5px] font-medium text-[var(--muted)]">
                Informations d&apos;émission
              </div>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--foreground)]">
                    Date d&apos;émission
                  </label>
                  <AppDateInput value={date} onChange={setDate} />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--foreground)]">
                    Ville d&apos;émission
                  </label>
                  <TextInput
                    value={ville}
                    onChange={(e) => setVille(e.target.value)}
                    size="sm"
                    radius="sm"
                    placeholder="Ville..."
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--foreground)]">
                    Objet (optionnel)
                  </label>
                  <TextInput
                    value={objet}
                    onChange={(e) => setObjet(e.target.value)}
                    placeholder="Ex : Demande de visa"
                    size="sm"
                    radius="sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] font-medium text-[var(--foreground)]">
                    Signataire habilité
                  </label>
                  <Select
                    data={SIGNATAIRE_PRESETS}
                    value={signataire}
                    onChange={(val) => setSignataire(val || "La Direction Générale")}
                    size="sm"
                    radius="sm"
                    searchable
                  />
                </div>
              </SimpleGrid>
            </div>

            {/* Optional one-off wording adjustment (collapsed by default) */}
            <Accordion variant="separated" radius="md">
              <Accordion.Item value="custom-text">
                <Accordion.Control icon={<FileCheck size={14} />}>
                  <Text size="xs" fw={600} c="dimmed">
                    Ajuster ponctuellement le texte (optionnel)
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="11px" c="dimmed" mb={2}>
                    Ce texte est déjà automatiquement rempli avec les données du salarié. Vous pouvez ajouter une précision ponctuelle si nécessaire :
                  </Text>
                  <Textarea
                    value={activeBodyText}
                    onChange={(e) => setCustomBody(e.target.value)}
                    minRows={5}
                    autosize
                    size="xs"
                  />
                  {customBody !== null && (
                    <Button
                      variant="subtle"
                      color="gray"
                      size="xs"
                      mt="xs"
                      onClick={() => setCustomBody(null)}
                    >
                      Rétablir le texte officiel
                    </Button>
                  )}
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>

            {/* Primary Action Button */}
            <Button
              type="submit"
              size="sm"
              h={38}
              radius="sm"
              fullWidth
              color="brand"
              leftSection={<Printer size={15} />}
              disabled={!currentEmployee}
              style={{ fontWeight: 500 }}
            >
              Générer et imprimer
            </Button>

            <p className="text-center text-[11.5px] text-[var(--muted)]">
              Archivé automatiquement dans le dossier du salarié.
            </p>
          </form>
        </div>

        {/* Right Column: Live A4 Printable Preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--muted)]">
              Aperçu en direct
            </span>
            <span className="rounded border border-[var(--border)] bg-[var(--card)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--muted-strong)]">
              A4
            </span>
          </div>

          <div
            className="flex min-h-[540px] flex-col justify-between rounded-lg border border-[var(--border)] bg-white p-7 text-[13px] leading-[1.7] text-slate-800 shadow-[var(--shadow-sm)]"
          >
            <div>
              {/* Header */}
              <div className="mb-6 flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="text-[13px] font-semibold uppercase tracking-wide text-slate-900">
                    {company?.name || "STE OURIDA STATION SARL"}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-slate-500">
                    {company?.address || "Ourida 4, Station Les Cerises, Route d'El Menzel, Sefrou"}
                  </div>
                  {company?.phone && (
                    <div className="text-[11.5px] text-slate-500 tabular-nums">
                      Tél : {company.phone}
                    </div>
                  )}
                </div>
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  A4
                </span>
              </div>

              {/* City and Date */}
              <div className="mb-6 text-right text-[12px] text-slate-500 tabular-nums">
                {ville}, le {formatDate(date)}
              </div>

              {/* Title */}
              <div className="my-6 text-center">
                <span className="inline-block border-b border-slate-900 pb-0.5 text-[14px] font-semibold uppercase tracking-[0.06em] text-slate-900">
                  {title}
                </span>
              </div>

              {/* Objet */}
              {objet ? (
                <div className="mb-5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] italic text-slate-700">
                  {objet}
                </div>
              ) : null}

              {/* Document Body */}
              <div className="whitespace-pre-line text-justify text-[13px] leading-relaxed text-slate-800">
                {activeBodyText || "Veuillez sélectionner un salarié pour prévisualiser le document."}
              </div>
            </div>

            {/* Signature & Legal Footer */}
            <div className="mt-12">
              <div className="mb-8 flex justify-end">
                <div className="w-52 rounded-md border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-600">
                    {signataire}
                  </div>
                  <div className="flex h-12 items-center justify-center text-[10px] text-slate-400">
                    Signature et cachet
                  </div>
                </div>
              </div>

              {/* Legal Footer */}
              <div className="border-t border-slate-200 pt-3 text-center text-[10px] leading-tight text-slate-400">
                {company?.legal_notice || `${company?.name} — ICE : ${company?.ice} — RC : ${company?.rc} — IF : ${company?.if_number} — Patente : ${company?.tp}`}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
