"use client";

import * as React from "react";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Building2,
  Check,
  ExternalLink,
  FileText,
  Inbox,
  Pencil,
  Plus,
  Printer,
  ShieldAlert,
  Trash2,
} from "lucide-react";

import {
  EmptyState,
  FilterBar,
  KpiTile,
  Panel,
  RowActions,
  SearchField,
  SegmentedControl,
  StatusPill,
  type StatusTone,
} from "@/components/app-ui";
import { PageHeading } from "@/components/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Textarea } from "@/components/ui/textarea";

type DemoRow = {
  id: string;
  ref: string;
  client: string;
  branch: string;
  date: string;
  amount: string;
  status: "valide" | "brouillon" | "retard" | "annule";
};

const DEMO_ROWS: DemoRow[] = [
  {
    id: "1",
    ref: "FAC-2026-0142",
    client: "Société Atlas Distribution SARL",
    branch: "34 Imam Mouslim (Dradeb)",
    date: "19/12/2026",
    amount: "14 280,00 MAD",
    status: "valide",
  },
  {
    id: "2",
    ref: "DEV-2026-0089",
    client: "Transport Nord Express",
    branch: "Sahat Al Madina",
    date: "18/12/2026",
    amount: "6 860,00 MAD",
    status: "brouillon",
  },
  {
    id: "3",
    ref: "FAC-2026-0137",
    client: "Garage Moderne Tanger",
    branch: "37 Imam Mouslim (Dradeb)",
    date: "04/12/2026",
    amount: "3 450,00 MAD",
    status: "retard",
  },
  {
    id: "4",
    ref: "BL-2026-0211",
    client: "Café Station Central",
    branch: "34 Imam Mouslim (Dradeb)",
    date: "02/12/2026",
    amount: "1 120,00 MAD",
    status: "annule",
  },
];

const STATUS_META: Record<DemoRow["status"], { label: string; tone: StatusTone }> = {
  valide: { label: "Validé", tone: "success" },
  brouillon: { label: "Brouillon", tone: "info" },
  retard: { label: "En retard", tone: "warning" },
  annule: { label: "Annulé", tone: "danger" },
};

const SWATCHES = [
  { name: "Canvas", hex: "#F6F7F9", token: "--background", bordered: true },
  { name: "Rail", hex: "#FAFBFD", token: "--sidebar-bg", bordered: true },
  { name: "Surface", hex: "#FFFFFF", token: "--card", bordered: true },
  { name: "Hairline", hex: "#EAECEF", token: "--border", bordered: false },
  { name: "Ink Primary", hex: "#0F172A", token: "--accent", bordered: false },
  { name: "Cobalt Focus", hex: "#2563EB", token: "--accent-cobalt", bordered: false },
];

export function DesignSystemShowcase() {
  const [segment, setSegment] = React.useState<"all" | DemoRow["status"]>("all");
  const [search, setSearch] = React.useState("");
  const [branch, setBranch] = React.useState("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const filteredRows = React.useMemo(() => {
    return DEMO_ROWS.filter((row) => {
      if (segment !== "all" && row.status !== segment) return false;
      if (branch !== "all" && row.branch !== branch) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          row.ref.toLowerCase().includes(q) ||
          row.client.toLowerCase().includes(q) ||
          row.branch.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [segment, branch, search]);

  return (
    <div className="grid gap-5">
      <PageHeading
        title="Système de composants"
        description="Fondation visuelle unique (Switzer variable, IBM Plex Sans Arabic, hairlines #EAECEF, micro-badges, tables Mercury et modales Radix opaques)."
        actions={
          <>
            <Button variant="secondary" onClick={() => setSegment("all")}>
              Réinitialiser les filtres
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="primary">
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  Ouvrir Dialog
                </Button>
              </DialogTrigger>
              <DialogContent size="md">
                <DialogHeader>
                  <DialogTitle>Nouveau document</DialogTitle>
                  <DialogDescription>
                    Surface opaque Radix Dialog sans transparence ni débordement de fond.
                  </DialogDescription>
                </DialogHeader>
                <DialogBody className="grid gap-3.5">
                  <Field label="Client">
                    <Input placeholder="Ex : Société Atlas Distribution" />
                  </Field>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Magasin">
                      <Select defaultValue="34">
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="34">34 Imam Mouslim (Dradeb)</SelectItem>
                          <SelectItem value="37">37 Imam Mouslim (Dradeb)</SelectItem>
                          <SelectItem value="sahat">Sahat Al Madina</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Montant HT (MAD)">
                      <Input type="number" defaultValue="1500" className="tabular-nums-lining text-end" />
                    </Field>
                  </div>
                  <Field label="Observations">
                    <Textarea placeholder="Notes internes optionnelles..." />
                  </Field>
                </DialogBody>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="secondary">Annuler</Button>
                  </DialogClose>
                  <Button variant="primary" onClick={() => setDialogOpen(false)}>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    Enregistrer
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        }
      />

      {/* 1. KPI Strip Specimen */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          variant="featured"
          label="Chiffre d'affaires (mois)"
          value="128 450,00 MAD"
          delta="+12.4%"
          deltaTone="success"
          meta="Objectif mensuel : 150 000 MAD"
        />
        <KpiTile
          label="Factures validées"
          value="42"
          delta="+6"
          deltaTone="success"
          meta="36 encaissées · 6 en attente"
        />
        <KpiTile
          label="Créances échues"
          value="3 450,00 MAD"
          delta="1 dossier"
          deltaTone="danger"
          meta="Échéance dépassée > 15 j"
        />
        <KpiTile
          label="Panier moyen POS"
          value="184,20 MAD"
          meta="Basé sur 198 tickets"
        />
      </section>

      {/* 2. Tokens & Typography */}
      <Panel
        title="Tokens de surface & typographie"
        subtitle="Switzer (Fontshare, auto-hébergé) pour l'UI & titres + IBM Plex Sans Arabic pour le RTL."
      >
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {SWATCHES.map((swatch) => (
              <div
                key={swatch.token}
                className="overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--card)]"
              >
                <div
                  className={swatch.bordered ? "h-12 border-b border-[var(--border)]" : "h-12"}
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="p-2.5">
                  <div className="text-[12px] font-medium text-[var(--foreground)]">
                    {swatch.name}
                  </div>
                  <div className="tabular-nums-lining text-[11px] text-[var(--muted)]">
                    {swatch.hex} · {swatch.token}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-soft)] p-4">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Switzer Variable · Display &amp; Headings
              </div>
              <div className="font-display mt-1 text-[21px] font-semibold tracking-[-0.025em] text-[var(--foreground)]">
                Tableau de bord financier
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--muted)]">
                Switzer · Tabular Lining Numerals
              </div>
              <div className="tabular-nums-lining mt-1 text-[16px] font-medium text-[var(--foreground)]">
                1 234 567,89 MAD · 98 400,00 MAD
              </div>
            </div>
            <div dir="rtl" className="border-t border-[var(--border)] pt-2.5 text-right" style={{ fontFamily: "var(--font-arabic), sans-serif" }}>
              <div className="text-[11px] font-medium text-[var(--muted)]">
                IBM Plex Sans Arabic · RTL
              </div>
              <div className="mt-0.5 text-[15px] font-semibold text-[var(--foreground)]">
                لوحة القيادة المالية · <bdi dir="ltr">128 450,00</bdi> درهم
              </div>
            </div>
          </div>
        </div>
      </Panel>

      {/* 3. Buttons & Micro-Badges */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Boutons & actions" subtitle="Hiérarchie stricte : Ink, Cobalt, Hairline, Danger, Icon 28×28.">
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Nouveau devis
              </Button>
              <Button variant="accent">
                Valider &amp; synchroniser
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Button>
              <Button variant="secondary">Exporter CSV</Button>
              <Button variant="ghost">Annuler</Button>
              <Button variant="danger">
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Supprimer
              </Button>
              <Button variant="danger-subtle">Archiver</Button>
              <Button variant="primary" disabled>
                Désactivé
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm">Petit (sm)</Button>
                <Button variant="secondary" size="md">Standard (md)</Button>
                <Button variant="secondary" size="lg">Grand (lg)</Button>
              </div>
              <RowActions
                actions={[
                  { label: "Ouvrir", icon: <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                  { label: "Modifier", icon: <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                  { label: "Imprimer", icon: <Printer className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                  { label: "Archiver", icon: <Archive className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                  { label: "Supprimer", icon: <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />, tone: "danger" },
                ]}
              />
            </div>
          </div>
        </Panel>

        <Panel
          title="Micro-badges & contrôle segmenté"
          subtitle="Point lumineux 5.5px + puce hairline blanche 6px (zéro pastel lourd)."
        >
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label="Validé & encaissé" tone="success" />
              <StatusPill label="Brouillon" tone="info" />
              <StatusPill label="En retard" tone="warning" />
              <StatusPill label="Annulé" tone="danger" />
              <StatusPill label="Archivé" tone="neutral" />
              <Badge tone="accent" dot={false}>V2.4</Badge>
            </div>

            <div className="border-t border-[var(--border)] pt-3.5">
              <SegmentedControl
                ariaLabel="Filtrer par état"
                value={segment}
                onChange={setSegment}
                options={[
                  { value: "all", label: "Tous", count: DEMO_ROWS.length },
                  { value: "valide", label: "Validés", count: 1 },
                  { value: "brouillon", label: "Brouillons", count: 1 },
                  { value: "retard", label: "Retard", count: 1 },
                ]}
              />
            </div>
          </div>
        </Panel>
      </div>

      {/* 4. Inputs & Validation States */}
      <Panel title="Champs & états de validation" subtitle="Défaut, recherche ⌘K, sélection, erreur 409 et désactivé.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Champ standard">
            <Input placeholder="Ex : Client Nord SARL" />
          </Field>
          <Field label="Recherche rapide">
            <SearchField value={search} onChange={setSearch} shortcut="⌘K" placeholder="Rechercher référence..." />
          </Field>
          <Field label="Magasin">
            <Select value={branch} onValueChange={setBranch}>
              <SelectTrigger>
                <SelectValue placeholder="Tous les magasins">
                  {branch === "all" ? "Tous les magasins" : branch}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les magasins</SelectItem>
                <SelectItem value="34 Imam Mouslim (Dradeb)">34 Imam Mouslim (Dradeb)</SelectItem>
                <SelectItem value="37 Imam Mouslim (Dradeb)">37 Imam Mouslim (Dradeb)</SelectItem>
                <SelectItem value="Sahat Al Madina">Sahat Al Madina</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Validation / Conflit (409)">
            <Input error defaultValue="DEV-2026-0089" />
            <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[var(--danger)]">
              <AlertTriangle className="h-3 w-3" strokeWidth={2} />
              Référence déjà utilisée dans ce dépôt.
            </span>
          </Field>
        </div>
      </Panel>

      {/* 5. Borderless-Outer Data Table */}
      <Panel
        title="Table de données (Mercury / Linear)"
        subtitle="Sans bordure externe lourde, icônes Lucide en ligne, montants alignés à droite."
        contentClassName="p-0"
      >
        <FilterBar
          left={
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Filtrer par n°, client, dépôt..."
              className="sm:w-[260px]"
            />
          }
          right={
            <SegmentedControl
              value={segment}
              onChange={setSegment}
              options={[
                { value: "all", label: "Tous", count: DEMO_ROWS.length },
                { value: "valide", label: "Validé" },
                { value: "brouillon", label: "Brouillon" },
                { value: "retard", label: "Retard" },
                { value: "annule", label: "Annulé" },
              ]}
            />
          }
        />

        {filteredRows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Inbox className="h-4 w-4" strokeWidth={1.75} />}
              title="Aucun document trouvé"
              description="Ajustez vos filtres ou réinitialisez la recherche pour afficher les résultats."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setBranch("all");
                    setSegment("all");
                  }}
                >
                  Réinitialiser
                </Button>
              }
            />
          </div>
        ) : (
          <Table minWidth={720}>
            <THead>
              <tr>
                <TH>Document</TH>
                <TH>Client</TH>
                <TH>Magasin</TH>
                <TH>Date</TH>
                <TH>État</TH>
                <TH className="text-end">Montant TTC</TH>
                <TH className="text-end">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {filteredRows.map((row) => {
                const status = STATUS_META[row.status];
                return (
                  <TR key={row.id}>
                    <TD>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
                          <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <span className="font-medium text-[var(--foreground)]">{row.ref}</span>
                      </div>
                    </TD>
                    <TD className="text-[var(--foreground)]">{row.client}</TD>
                    <TD>
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
                        <Building2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        {row.branch}
                      </span>
                    </TD>
                    <TD className="text-[12.5px] text-[var(--muted)]">{row.date}</TD>
                    <TD>
                      <StatusPill label={status.label} tone={status.tone} />
                    </TD>
                    <TD className="text-end font-medium text-[var(--foreground)]">
                      {row.amount}
                    </TD>
                    <TD className="text-end">
                      <RowActions
                        actions={[
                          { label: "Ouvrir", icon: <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                          { label: "Modifier", icon: <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                          { label: "Imprimer", icon: <Printer className="h-3.5 w-3.5" strokeWidth={1.75} /> },
                        ]}
                      />
                    </TD>
                  </TR>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>

      {/* 6. Empty & Permission Blocked (403) States */}
      <div className="grid gap-4 lg:grid-cols-2">
        <EmptyState
          icon={<Inbox className="h-4 w-4" strokeWidth={1.75} />}
          title="État vide standard"
          description="Aucune écriture enregistrée sur cette période. Créez votre premier élément."
          action={
            <Button variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              Créer un élément
            </Button>
          }
        />
        <EmptyState
          icon={<ShieldAlert className="h-4 w-4 text-[var(--danger)]" strokeWidth={1.75} />}
          title="Accès restreint (403)"
          description="Ce module requiert un compte Superadmin ou l'activation du droit correspondant."
          action={
            <Button variant="secondary" size="sm">
              Retour au tableau de bord
            </Button>
          }
        />
      </div>
    </div>
  );
}
