"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Grid,
  Group,
  Modal,
  Select,
  Stack,
  Switch,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@/lib/notifications";
import {
  Check,
  Clock,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  Send,
  Settings,
  Smartphone,
  X,
} from "lucide-react";

import { KpiTile } from "@/components/app-ui/kpi-tile";
import { PageHeading } from "@/components/page-heading";
import {
  envoyerNotificationMessageAction,
  updateMessagerieConfigAction,
} from "@/app/actions";
import {
  type EntityRecord,
  type MessagerieCanal,
  type MessagerieConfigRecord,
  type MessagerieLogRecord,
  type MessagerieNotificationType,
} from "@/lib/types";
import { formatDateLong } from "@/lib/utils";

type Props = {
  config: MessagerieConfigRecord;
  logs: MessagerieLogRecord[];
  clients: EntityRecord[];
};

export function MessagerieHub({ config: initialConfig, logs: initialLogs, clients }: Props) {
  const [config, setConfig] = useState(initialConfig);
  const [logs, setLogs] = useState(initialLogs);
  const [activeTab, setActiveTab] = useState<string | null>("logs");
  const [isPending, startTransition] = useTransition();

  // Search & Filters
  const [search, setSearch] = useState("");
  const [canalFilter, setCanalFilter] = useState<string | null>("all");

  // Send Message Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [destNom, setDestNom] = useState("");
  const [destTel, setDestTel] = useState("");
  const [canal, setCanal] = useState<MessagerieCanal>("whatsapp");
  const [typeNotif, setTypeNotif] = useState<MessagerieNotificationType>("libre");
  const [messageText, setMessageText] = useState("");

  // Templates Editor
  const [templates, setTemplates] = useState(config.templates_json || {});
  const [activeTemplateKey, setActiveTemplateKey] = useState<string>("commande");

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchCanal = canalFilter === "all" || !canalFilter || l.canal === canalFilter;
      const matchSearch =
        !search ||
        l.destinataire_nom.toLowerCase().includes(search.toLowerCase()) ||
        l.destinataire_telephone.includes(search) ||
        l.message.toLowerCase().includes(search.toLowerCase()) ||
        (l.document_numero && l.document_numero.toLowerCase().includes(search.toLowerCase()));
      return matchCanal && matchSearch;
    });
  }, [logs, search, canalFilter]);

  const handleClientSelect = (clientIdStr: string | null) => {
    setSelectedClient(clientIdStr);
    if (!clientIdStr) return;
    const client = clients.find((c) => String(c.id) === clientIdStr);
    if (client) {
      setDestNom(client.name);
      setDestTel(client.phone || "");
    }
  };

  const handleSend = () => {
    if (!destTel.trim() || !messageText.trim()) {
      notifications.show({
        color: "red",
        title: "Champs requis",
        message: "Veuillez saisir un numéro de téléphone et un message.",
      });
      return;
    }

    startTransition(async () => {
      const res = await envoyerNotificationMessageAction({
        canal,
        typeNotification: typeNotif,
        destinataireNom: destNom || "Client",
        destinataireTelephone: destTel,
        message: messageText,
      });

      if (res.success) {
        notifications.show({
          color: "teal",
          title: "Message envoyé",
          message: canal === "whatsapp" ? "Notification WhatsApp transmise avec succès." : "SMS envoyé.",
        });

        if (res.whatsappUrl) {
          window.open(res.whatsappUrl, "_blank");
        }

        setModalOpen(false);
        setMessageText("");
      } else {
        notifications.show({
          color: "red",
          title: "Erreur d'envoi",
          message: res.error || "Impossible d'envoyer le message.",
        });
      }
    });
  };

  const handleSaveConfig = () => {
    startTransition(async () => {
      const res = await updateMessagerieConfigAction({
        ...config,
        templates_json: templates,
      });

      if (res.success && res.config) {
        setConfig(res.config);
        notifications.show({
          color: "teal",
          title: "Configuration enregistrée",
          message: "Les paramètres de messagerie ont été mis à jour.",
        });
      } else {
        notifications.show({
          color: "red",
          title: "Erreur",
          message: res.error || "Impossible d'enregistrer la configuration.",
        });
      }
    });
  };

  return (
    <div className="space-y-4">
      <PageHeading
        title="Messagerie & WhatsApp"
        description="Notifications de commandes, livraisons et envoi de factures."
        actions={
          <Button
            leftSection={<Send size={15} />}
            color="brand"
            size="sm"
            radius="sm"
            onClick={() => setModalOpen(true)}
          >
            Nouveau message
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          variant="featured"
          label="WhatsApp Business"
          value={`${logs.filter((l) => l.canal === "whatsapp").length} envois`}
          meta={config.whatsapp_actif ? "Connecté · Cloud API & wa.me" : "Désactivé"}
        />
        <KpiTile
          label="Passerelle SMS"
          value={`${logs.filter((l) => l.canal === "sms").length} SMS`}
          meta={`${config.sms_actif ? "Actif" : "Inactif"} · ${config.sms_sender_id || "HALOUI"}`}
        />
        <KpiTile
          label="Délivrabilité"
          value={
            logs.length > 0
              ? `${Math.round((logs.filter((l) => l.statut !== "echec").length / logs.length) * 100)} %`
              : "100 %"
          }
          meta={`${logs.filter((l) => l.statut === "echec").length} échec(s)`}
        />
        <KpiTile
          label="Automatisations"
          value={`${[config.auto_notify_commande, config.auto_notify_livraison, config.auto_notify_facture].filter(Boolean).length} / 3`}
          meta="Commandes, BL et Factures"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={setActiveTab} unstyled>
        <div className="mb-3 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
          {[
            { value: "logs", label: `Historique (${logs.length})`, icon: MessageSquare },
            { value: "templates", label: "Modèles de messages", icon: Smartphone },
            { value: "config", label: "Passerelle & API", icon: Settings },
          ].map(({ value, label, icon: Icon }) => {
            const isActive = activeTab === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setActiveTab(value)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  isActive
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon size={13} />
                {label}
              </button>
            );
          })}
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* TAB 1: LOGS */}
          <Tabs.Panel value="logs">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 px-4 py-3">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <TextInput
                  size="xs"
                  radius="md"
                  placeholder="Rechercher destinataire, téléphone, document..."
                  value={search}
                  onChange={(e) => setSearch(e.currentTarget.value)}
                  className="w-full sm:w-[300px]"
                />
                <Select
                  size="xs"
                  radius="md"
                  value={canalFilter}
                  onChange={setCanalFilter}
                  data={[
                    { value: "all", label: "Tous les canaux" },
                    { value: "whatsapp", label: "WhatsApp" },
                    { value: "sms", label: "SMS" },
                  ]}
                  className="w-[155px]"
                />
              </div>
              <span className="text-[11.5px] text-slate-500 tabular-nums">
                {filteredLogs.length} message{filteredLogs.length > 1 ? "s" : ""}
              </span>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                  <MessageSquare size={18} />
                </div>
                <div className="text-[13.5px] font-semibold text-slate-900">
                  Aucun message envoyé
                </div>
                <p className="mt-1 max-w-sm text-[12px] text-slate-500">
                  Vos notifications WhatsApp et SMS (commandes, livraisons, factures) apparaîtront ici.
                </p>
                <Button
                  mt="md"
                  size="xs"
                  radius="md"
                  color="dark"
                  leftSection={<Send size={13} />}
                  onClick={() => setModalOpen(true)}
                >
                  Envoyer un message
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead className="bg-slate-50 text-[11px] font-medium text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className="px-4 py-2.5">Canal</th>
                      <th className="px-3 py-2.5">Type</th>
                      <th className="px-3 py-2.5">Destinataire</th>
                      <th className="px-3 py-2.5">Téléphone</th>
                      <th className="px-3 py-2.5">Document</th>
                      <th className="px-3 py-2.5">Message</th>
                      <th className="px-3 py-2.5">Statut</th>
                      <th className="px-3 py-2.5">Date</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-800">
                          {l.canal === "whatsapp" ? "WhatsApp" : "SMS"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                          {l.type_notification}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-medium text-slate-900">
                          {l.destinataire_nom}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-600">
                          {l.destinataire_telephone}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[11.5px] text-slate-600 tabular-nums">
                          {l.document_numero || "—"}
                        </td>
                        <td className="max-w-[260px] px-3 py-2.5 text-[11.5px] text-slate-600">
                          <div className="line-clamp-2" title={l.message}>
                            {l.message}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[11.5px] font-medium">
                          <span
                            className={
                              l.statut === "envoye" || l.statut === "delivre"
                                ? "text-emerald-700"
                                : l.statut === "echec"
                                ? "text-red-600"
                                : "text-amber-700"
                            }
                          >
                            {l.statut}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-slate-500 tabular-nums">
                          {formatDateLong(l.created_at)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right">
                          {l.canal === "whatsapp" && (
                            <ActionIcon
                              variant="subtle"
                              color="dark"
                              size="sm"
                              title="Ouvrir WhatsApp Web"
                              onClick={() => {
                                const url = `https://wa.me/${l.destinataire_telephone}?text=${encodeURIComponent(l.message)}`;
                                window.open(url, "_blank");
                              }}
                            >
                              <ExternalLink size={13} />
                            </ActionIcon>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Tabs.Panel>

          {/* TAB 2: TEMPLATES */}
          <Tabs.Panel value="templates">
            <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              {/* Left list */}
              <div className="p-4 lg:col-span-4 space-y-4">
                <div>
                  <h3 className="text-[13px] font-semibold text-slate-900">
                    Modèles automatiques
                  </h3>
                  <div className="mt-2.5 space-y-1">
                    {[
                      { key: "commande", label: "Confirmation de commande (BC)" },
                      { key: "livraison", label: "Avis d'expédition / livraison (BL)" },
                      { key: "facture", label: "Facture client & lien de paiement" },
                      { key: "devis", label: "Devis personnalisé" },
                    ].map((t) => {
                      const active = activeTemplateKey === t.key;
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setActiveTemplateKey(t.key)}
                          className={`w-full rounded-md px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${
                            active
                              ? "bg-slate-900 text-white"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="mb-2 text-[11px] font-medium text-slate-500">
                    Variables (cliquez pour insérer)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "{client_nom}",
                      "{numero_document}",
                      "{total_ttc}",
                      "{reste}",
                      "{lien_document}",
                      "{company_name}",
                    ].map((token) => (
                      <button
                        key={token}
                        type="button"
                        onClick={() =>
                          setTemplates({
                            ...templates,
                            [activeTemplateKey]: `${templates[activeTemplateKey] || ""}${
                              templates[activeTemplateKey] ? " " : ""
                            }${token}`,
                          })
                        }
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:bg-slate-100"
                      >
                        {token}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right editor & preview */}
              <div className="p-4 sm:p-5 lg:col-span-8 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[13.5px] font-semibold text-slate-900">
                    Message : {activeTemplateKey}
                  </h3>
                  <span className="text-[11px] text-slate-500">WhatsApp & SMS</span>
                </div>

                <Textarea
                  rows={6}
                  radius="md"
                  size="xs"
                  value={templates[activeTemplateKey] || ""}
                  onChange={(e) =>
                    setTemplates({
                      ...templates,
                      [activeTemplateKey]: e.target.value,
                    })
                  }
                  placeholder="Saisissez le texte du modèle..."
                />

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[10.5px] font-medium text-slate-500">
                    Aperçu du message
                  </div>
                  <div className="mt-2 whitespace-pre-wrap text-[12.5px] leading-relaxed text-slate-800">
                    {(templates[activeTemplateKey] || "")
                      .replace(/{client_nom}/g, "Société Skoura Voyage")
                      .replace(/{numero_document}/g, "FAC-2026-0042")
                      .replace(/{total_ttc}/g, "14 500.00")
                      .replace(/{reste}/g, "4 500.00")
                      .replace(/{lien_document}/g, "https://haloui.ma/portal/p/token")
                      .replace(/{company_name}/g, "Votre société")}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    size="sm"
                    radius="md"
                    color="dark"
                    loading={isPending}
                    onClick={handleSaveConfig}
                  >
                    Enregistrer les modèles
                  </Button>
                </div>
              </div>
            </div>
          </Tabs.Panel>

          {/* TAB 3: CONFIG */}
          <Tabs.Panel value="config">
            <div className="p-4 sm:p-5 space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* WhatsApp */}
                <div className="space-y-4 rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[13.5px] font-semibold text-slate-900">
                        WhatsApp Business
                      </h3>
                      <p className="mt-0.5 text-[11.5px] text-slate-500">
                        Meta Graph API. Sans identifiants, ouvre un lien <code className="font-mono">wa.me</code> pré-rempli.
                      </p>
                    </div>
                    <Switch
                      size="xs"
                      color="dark"
                      checked={config.whatsapp_actif}
                      onChange={(e) =>
                        setConfig({ ...config, whatsapp_actif: e.currentTarget.checked })
                      }
                    />
                  </div>

                  <div className="space-y-3">
                    <TextInput
                      size="xs"
                      radius="md"
                      label="Phone Number ID"
                      placeholder="ex: 104829104928192"
                      value={config.whatsapp_phone_number_id || ""}
                      onChange={(e) =>
                        setConfig({ ...config, whatsapp_phone_number_id: e.target.value })
                      }
                    />
                    <TextInput
                      size="xs"
                      radius="md"
                      label="System User Access Token"
                      type="password"
                      placeholder="EAAG..."
                      value={config.whatsapp_access_token || ""}
                      onChange={(e) =>
                        setConfig({ ...config, whatsapp_access_token: e.target.value })
                      }
                    />
                    <TextInput
                      size="xs"
                      radius="md"
                      label="WhatsApp Business Account ID (WABA)"
                      placeholder="ex: 9840281940284"
                      value={config.whatsapp_business_account_id || ""}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          whatsapp_business_account_id: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                {/* SMS */}
                <div className="space-y-4 rounded-lg border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[13.5px] font-semibold text-slate-900">
                        Passerelle SMS
                      </h3>
                      <p className="mt-0.5 text-[11.5px] text-slate-500">
                        Envoi direct via Twilio ou passerelle SMS locale.
                      </p>
                    </div>
                    <Switch
                      size="xs"
                      color="dark"
                      checked={config.sms_actif}
                      onChange={(e) =>
                        setConfig({ ...config, sms_actif: e.currentTarget.checked })
                      }
                    />
                  </div>

                  <div className="space-y-3">
                    <TextInput
                      size="xs"
                      radius="md"
                      label="Nom d'expéditeur (Sender ID)"
                      placeholder="ex: HALOUI"
                      value={config.sms_sender_id || ""}
                      onChange={(e) =>
                        setConfig({ ...config, sms_sender_id: e.target.value })
                      }
                    />
                    <TextInput
                      size="xs"
                      radius="md"
                      label="Clé d'API SMS"
                      type="password"
                      placeholder="api_key_live_..."
                      value={config.sms_api_key || ""}
                      onChange={(e) =>
                        setConfig({ ...config, sms_api_key: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Automations full width */}
              <div className="rounded-lg border border-slate-200 p-4">
                <h3 className="text-[13.5px] font-semibold text-slate-900">
                  Déclencheurs automatiques
                </h3>
                <div className="mt-3 divide-y divide-slate-100">
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-[12.5px] text-slate-700">
                      Validation d&apos;une commande (BC)
                    </span>
                    <Switch
                      size="xs"
                      color="dark"
                      checked={config.auto_notify_commande}
                      onChange={(e) =>
                        setConfig({ ...config, auto_notify_commande: e.currentTarget.checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-[12.5px] text-slate-700">
                      Expédition d&apos;un bon de livraison (BL)
                    </span>
                    <Switch
                      size="xs"
                      color="dark"
                      checked={config.auto_notify_livraison}
                      onChange={(e) =>
                        setConfig({ ...config, auto_notify_livraison: e.currentTarget.checked })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-[12.5px] text-slate-700">
                      Émission d&apos;une facture (avec lien de consultation)
                    </span>
                    <Switch
                      size="xs"
                      color="dark"
                      checked={config.auto_notify_facture}
                      onChange={(e) =>
                        setConfig({ ...config, auto_notify_facture: e.currentTarget.checked })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  size="sm"
                  radius="md"
                  color="dark"
                  loading={isPending}
                  onClick={handleSaveConfig}
                >
                  Enregistrer la configuration
                </Button>
              </div>
            </div>
          </Tabs.Panel>
        </section>
      </Tabs>

      {/* Modal Envoi Message Direct */}
      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        centered
        overlayProps={{ backgroundOpacity: 0.45, blur: 2 }}
        styles={{
          content: { backgroundColor: "var(--card)" },
          header: { backgroundColor: "var(--card)" },
          body: { backgroundColor: "var(--card)" },
        }}
        title={<Text fw={700}>Envoyer une notification client</Text>}
        size="lg"
      >
        <Stack gap="md">
          <Select
            label="Choisir un client enregistré"
            placeholder="Sélectionner un client..."
            searchable
            clearable
            value={selectedClient}
            onChange={handleClientSelect}
            data={clients.map((c) => ({
              value: String(c.id),
              label: `${c.name} (${c.phone || "Pas de tél"})`,
            }))}
          />

          <Grid>
            <Grid.Col span={6}>
              <TextInput
                label="Nom du destinataire"
                required
                value={destNom}
                onChange={(e) => setDestNom(e.target.value)}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput
                label="N° Téléphone / WhatsApp"
                placeholder="06XXXXXXXX ou +212..."
                required
                value={destTel}
                onChange={(e) => setDestTel(e.target.value)}
              />
            </Grid.Col>
          </Grid>

          <Grid>
            <Grid.Col span={6}>
              <Select
                label="Canal d'envoi"
                value={canal}
                onChange={(v) => setCanal((v as MessagerieCanal) || "whatsapp")}
                data={[
                  { value: "whatsapp", label: "WhatsApp Business" },
                  { value: "sms", label: "SMS Direct" },
                ]}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <Select
                label="Type de notification"
                value={typeNotif}
                onChange={(v) => setTypeNotif((v as MessagerieNotificationType) || "libre")}
                data={[
                  { value: "libre", label: "Message Libre" },
                  { value: "commande", label: "Confirmation Commande" },
                  { value: "livraison", label: "Confirmation Livraison" },
                  { value: "facture", label: "Facture & Lien" },
                  { value: "devis", label: "Devis" },
                  { value: "rappel", label: "Rappel d'échéance" },
                ]}
              />
            </Grid.Col>
          </Grid>

          <Textarea
            label="Message à envoyer"
            required
            rows={5}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Écrivez votre message ici..."
          />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button
              color={canal === "whatsapp" ? "teal" : "blue"}
              leftSection={<Send size={16} />}
              loading={isPending}
              onClick={handleSend}
            >
              {canal === "whatsapp" ? "Envoyer par WhatsApp" : "Envoyer par SMS"}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
