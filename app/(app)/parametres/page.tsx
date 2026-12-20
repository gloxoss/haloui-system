import {
  deleteBranchAction,
  manualBackupAction,
  resetBusinessDataAction,
  saveBranchAction,
  saveCompanyAction,
  saveFeatureFlagsAction,
} from "@/app/actions";
import { StatusPill } from "@/components/app-ui/status-pill";
import { AttestationTemplateEditor } from "@/components/attestation-template-editor";
import { PageHeading } from "@/components/page-heading";
import { ProductUnitsEditor } from "@/components/product-units-editor";
import { RelancesSettingsPanel } from "@/components/relances/relances-settings-panel";
import {
  ParametresTabs,
  type ParametresTabItem,
} from "@/components/settings/parametres-tabs";
import { PortalSyncCard } from "@/components/settings/portal-sync-card";
import { ThemeSelectorForm } from "@/components/theme-selector-form";
import { UploadField } from "@/components/upload-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Table, TD, TH, THead } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { requireAuth } from "@/lib/auth";
import { getActiveCompany } from "@/lib/company";
import {
  APP_VERSION,
  FEATURE_TOGGLE_DEFINITIONS,
} from "@/lib/constants";
import {
  getFeatureFlags,
  getPortalSyncSettings,
  getProductUnits,
  getRelanceSettings,
  getThemeSettings,
  listBranches,
} from "@/lib/data";
import { getServerDictionary, getServerLocale } from "@/lib/i18n/server";
import { BACKUP_DIR, DB_PATH } from "@/lib/runtime-paths";
import { cn } from "@/lib/utils";
import { Building2, CheckCircle2, Lock } from "lucide-react";

function downloadLinkClass() {
  return cn(
    "motion-press inline-flex h-9 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] px-3 text-[12.5px] font-medium text-[var(--foreground)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)]",
  );
}

const FEATURE_LOCALES_AR: Record<string, { label: string; description: string }> = {
  devis: { label: "الدوڤيات (Devis)", description: "تفعيل إنشاء وعرض عروض الأسعار والدوڤيات." },
  factures: { label: "الفواتير (Factures)", description: "تفعيل إنشاء وعرض الفواتير التجارية الرسمية." },
  relances: { label: "استخلاص الديون والإنذارات", description: "تفعيل سيناريوهات التذكير الآلية بالواتساب والإيميل والبالنص إيجي." },
  bons_livraison: { label: "بونات التوصيل (BL)", description: "تفعيل بونات التسليم وخروج السلعة للكليان." },
  bons_sortie: { label: "بونات الخروج (BS)", description: "تفعيل بونات خروج السلعة وتحويلها بين المحلات." },
  bons_commande: { label: "بونات الكوموند (BC)", description: "تفعيل بونات الطلب وشراء السلعة من الفورنيسور." },
  produits: { label: "السلعة والمنتوجات", description: "تفعيل كتالوج السلعة، الأثمنة والتعديل الجماعي." },
  clients: { label: "الكليان والزبناء", description: "تفعيل دليل وحسابات الكليان وأرقام ICE." },
  fournisseurs: { label: "الفورنيسور والموردين", description: "تفعيل دليل الموردين وحسابات الشراء." },
  chiffre_affaires: { label: "المداخيل ولاكيس", description: "تفعيل تتبع ومقارنة مداخيل الصندوق والمبيعات." },
  personnel: { label: "المستخدمين والعمال", description: "تفعيل ملفات المستخدمين، الأجور والتتبع." },
  attestations: { label: "شهادات العمل", description: "تفعيل إصدار وطباعة شهادات العمل الرسمية." },
  multi_societes: { label: "الشركات المتعددة (Multi-Sociétés)", description: "تفعيل التبديل بين عدة شركات ومحطات قانونية في أعلى الصفحة." },
  multi_branches: { label: "المحلات والمحطات المتعددة (Multi-Magasins)", description: "تفعيل إدارة وتحديد نقاط البيع والمحلات في الفواتير والتقارير." },
  multi_langue: { label: "تغيير اللغة (فرنسية / عربية)", description: "تفعيل زر التبديل بين اللغتين في رأس الصفحة." },
  utilisateurs: { label: "حسابات المستخدمين", description: "تفعيل إدارة الحسابات، الصلاحيات وسجل العمليات (خاص بالسوبر أدمين)." },
  gestion_tva: { label: "إدارة الضريبة على القيمة المضافة (TVA)", description: "تفعيل حساب وعرض الضريبة (TVA) في المنتجات والوثائق التجارية." },
};

const CATEGORY_META: Record<
  "commercial" | "caisse" | "rh" | "multientite" | "systeme",
  { fr: string; ar: string; badge: string }
> = {
  commercial: {
    fr: "Ventes, achats et documents",
    ar: "المبيعات، الشراء والوثائق التجارية",
    badge: "9 modules",
  },
  caisse: {
    fr: "Caisse et suivi financier",
    ar: "التتبع المالي والصندوق اليومي",
    badge: "1 module",
  },
  rh: {
    fr: "Ressources humaines et attestations",
    ar: "الموارد البشرية وشهادات العمل",
    badge: "2 modules",
  },
  multientite: {
    fr: "Multi-sociétés et multi-magasins",
    ar: "الشركات ونقاط البيع المتعددة",
    badge: "2 modules",
  },
  systeme: {
    fr: "Système, langue et utilisateurs",
    ar: "النظام، اللغة والمستخدمين",
    badge: "2 modules",
  },
};

export default async function ParametresPage() {
  const session = await requireAuth();
  const isSuperadmin = session.user.role === "superadmin";
  const isAdmin = session.user.role === "admin";

  const locale = await getServerLocale();
  const isAr = locale === "ar";
  const dict = getServerDictionary(locale);

  const company = await getActiveCompany();
  const branches = listBranches({ companyId: company.id });
  const featureFlags = getFeatureFlags();
  const themeSettings = getThemeSettings();
  const productUnits = getProductUnits();
  const relanceSettings = getRelanceSettings(company.id);
  const portalSyncSettings = isSuperadmin ? getPortalSyncSettings() : null;

  const pageDescription = isSuperadmin
    ? dict.settings.subtitle
    : isAdmin
      ? isAr
        ? "إدارة معلومات الشركة، نقط البيع، الهوية البصرية ونماذج الشواهد"
        : "Société, magasins, apparence, modules et modèles d'attestations."
      : isAr
        ? "تفضيلات العرض ومعلومات الشركة"
        : "Informations de l'entreprise et préférences d'affichage.";

  const generalContent = (
    <div className="max-w-4xl">
      {isSuperadmin || isAdmin ? (
        <Card className="haloui-card p-5">
          <h3 className="text-[14px] font-semibold tracking-tight">
            {dict.settings.companyInfo}
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--muted)]">
            {dict.settings.companyInfoDesc}
          </p>
          <form action={saveCompanyAction} className="mt-4 space-y-4">
            <input type="hidden" name="id" value={company.id} />
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label={dict.settings.raisonSociale}>
                <Input name="name" defaultValue={company.name} required />
              </Field>
              <Field label={dict.settings.arabicName}>
                <Input
                  name="arabic_name"
                  defaultValue={company.arabic_name}
                  required
                  className="font-[var(--font-arabic)]"
                />
              </Field>
            </div>

            <Field label={dict.settings.address}>
              <Textarea
                name="address"
                defaultValue={company.address}
                className="min-h-20"
              />
            </Field>

            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label={dict.settings.phone}>
                <Input name="phone" defaultValue={company.phone} />
              </Field>
              <Field label={dict.settings.gsm}>
                <Input name="gsm" defaultValue={company.gsm} />
              </Field>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={dict.settings.rc}>
                <Input name="rc" defaultValue={company.rc} />
              </Field>
              <Field label={dict.settings.ifNumber}>
                <Input name="if_number" defaultValue={company.if_number} />
              </Field>
              <Field label={dict.settings.tp}>
                <Input name="tp" defaultValue={company.tp} />
              </Field>
              <Field label={dict.settings.ice}>
                <Input name="ice" defaultValue={company.ice} />
              </Field>
            </div>

            <Field label={dict.settings.legalNotice}>
              <Textarea
                name="legal_notice"
                defaultValue={company.legal_notice}
                className="min-h-20"
              />
            </Field>

            <UploadField
              name="logo_path"
              folder="logos"
              initialValue={company.logo_path}
              label={dict.settings.logo}
            />

            <div className="pt-1">
              <SubmitButton className="motion-press w-full sm:w-auto">
                {dict.settings.saveCompanyInfo}
              </SubmitButton>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="haloui-card p-5">
          <div className="flex items-center gap-3 border-b border-[var(--border)] pb-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                {company.name}
              </h3>
              <p className="text-[12px] text-[var(--muted)]">{company.arabic_name}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 text-[12px]">
            <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
              <span className="font-medium text-[var(--foreground)]">
                {dict.settings.address} :
              </span>{" "}
              <span className="text-[var(--muted)]">{company.address || "N/A"}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <span className="font-medium text-[var(--foreground)]">
                  {dict.settings.phone} :
                </span>{" "}
                <span className="text-[var(--muted)]">{company.phone || "N/A"}</span>
              </div>
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <span className="font-medium text-[var(--foreground)]">
                  {dict.settings.gsm} :
                </span>{" "}
                <span className="text-[var(--muted)]">{company.gsm || "N/A"}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <div className="font-medium text-[var(--foreground)]">RC</div>
                <div className="text-[var(--muted)] tabular-nums">{company.rc || "—"}</div>
              </div>
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <div className="font-medium text-[var(--foreground)]">IF</div>
                <div className="text-[var(--muted)] tabular-nums">{company.if_number || "—"}</div>
              </div>
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <div className="font-medium text-[var(--foreground)]">Patente</div>
                <div className="text-[var(--muted)] tabular-nums">{company.tp || "—"}</div>
              </div>
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3">
                <div className="font-medium text-[var(--foreground)]">ICE</div>
                <div className="text-[var(--muted)] tabular-nums">{company.ice || "—"}</div>
              </div>
            </div>

            {company.legal_notice ? (
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-3 text-[11.5px] text-[var(--muted)]">
                {company.legal_notice}
              </div>
            ) : null}
          </div>
        </Card>
      )}
    </div>
  );

  const branchesContent = (
    <Card className="haloui-card p-5">
      <div>
        <h3 className="text-[14px] font-semibold tracking-tight">
          {dict.settings.storesTitle} · {company.name} ({branches.length})
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--muted)]">
          {dict.settings.storesDesc}
        </p>
      </div>

      {isSuperadmin || isAdmin ? (
        <form
          action={saveBranchAction}
          className="mt-4 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-4"
        >
          <input type="hidden" name="company_id" value={company.id} />
          <div className="text-[12.5px] font-semibold text-[var(--foreground)]">
            {dict.settings.addNewStore}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Field label={dict.settings.storeName}>
              <Input
                name="name"
                placeholder={
                  isAr ? "مثال: محل المدينة / Centre-Ville" : "Ex : Boutique Centre-Ville"
                }
                required
              />
            </Field>
            <Field label={dict.settings.storePhone}>
              <Input name="phone" placeholder="Ex : 0539 00 00 00" />
            </Field>
            <Field label={dict.settings.storeAddress}>
              <Input
                name="address"
                placeholder={
                  isAr
                    ? "مثال: شارع الحسن الثاني، طنجة"
                    : "Ex : Bd Hassan II, Tanger"
                }
              />
            </Field>
          </div>
          <input type="hidden" name="active" value="1" />
          <div>
            <SubmitButton className="motion-press">
              {dict.settings.createStore}
            </SubmitButton>
          </div>
        </form>
      ) : null}

      <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--border)]">
        <Table>
          <THead>
            <tr>
              <TH>{dict.settings.storeCol}</TH>
              <TH>{dict.settings.coordsCol}</TH>
              <TH>{dict.settings.statusCol}</TH>
              {(isSuperadmin || isAdmin) && (
                <TH className={isAr ? "text-left" : "text-right"}>
                  {dict.settings.actionsCol}
                </TH>
              )}
            </tr>
          </THead>
          <tbody>
            {branches.map((branch) => (
              <tr key={branch.id} className="border-b border-[var(--border)] last:border-b-0">
                <TD className="w-72">
                  {isSuperadmin || isAdmin ? (
                    <details className="group">
                      <summary className="cursor-pointer list-none font-medium text-[var(--foreground)] transition hover:text-[var(--accent-cobalt)]">
                        <span className="inline-flex items-center gap-2">
                          <span>{branch.name}</span>
                          <span className="text-[11px] text-[var(--muted)] underline group-open:hidden">
                            {dict.settings.editStore}
                          </span>
                        </span>
                      </summary>
                      <form
                        action={saveBranchAction}
                        className="mt-3 space-y-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--card)] p-3 shadow-sm"
                      >
                        <input type="hidden" name="id" value={branch.id} />
                        <div className="grid gap-2.5 md:grid-cols-2">
                          <Field label={dict.settings.storeName}>
                            <Input name="name" defaultValue={branch.name} required />
                          </Field>
                          <Field label={dict.settings.storePhone}>
                            <Input name="phone" defaultValue={branch.phone} />
                          </Field>
                        </div>
                        <Field label={dict.settings.storeAddress}>
                          <Input name="address" defaultValue={branch.address} />
                        </Field>
                        <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium">
                          <input
                            type="checkbox"
                            name="active"
                            value="1"
                            defaultChecked={Boolean(branch.active)}
                            className="h-3.5 w-3.5 accent-[var(--accent)]"
                          />
                          {dict.settings.storeActiveLabel}
                        </label>
                        <div className="pt-0.5">
                          <SubmitButton variant="secondary">
                            {dict.settings.updateStore}
                          </SubmitButton>
                        </div>
                      </form>
                    </details>
                  ) : (
                    <span className="font-medium text-[var(--foreground)]">
                      {branch.name}
                    </span>
                  )}
                </TD>
                <TD>
                  <div className="font-medium text-[var(--foreground)]">
                    {branch.address ||
                      (isAr ? "لا يوجد عنوان" : "Aucune adresse")}
                  </div>
                  <div className="text-[11.5px] text-[var(--muted)] tabular-nums">
                    {branch.phone ||
                      (isAr ? "لا يوجد هاتف" : "Aucun téléphone")}
                  </div>
                </TD>
                <TD>
                  <StatusPill
                    label={
                      branch.active
                        ? dict.settings.activeStatus
                        : dict.settings.inactiveStatus
                    }
                    tone={branch.active ? "success" : "neutral"}
                  />
                </TD>
                {(isSuperadmin || isAdmin) && (
                  <TD className={isAr ? "text-left" : "text-right"}>
                    <form action={deleteBranchAction} className="inline-block">
                      <input type="hidden" name="id" value={branch.id} />
                      <ConfirmSubmitButton
                        type="submit"
                        variant="ghost"
                        className="text-[12px] text-rose-600 hover:bg-rose-50"
                        message={`${dict.settings.deleteStoreConfirm} (${branch.name})`}
                      >
                        {dict.settings.deleteStore}
                      </ConfirmSubmitButton>
                    </form>
                  </TD>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </Card>
  );

  const appearanceContent = (
    <Card className="haloui-card p-5">
      <div className="mb-3.5">
        <h3 className="text-[14px] font-semibold tracking-tight">
          {dict.settings.themes}
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--muted)]">
          {dict.settings.themesDesc}
        </p>
      </div>
      <ThemeSelectorForm initialSettings={themeSettings} />
    </Card>
  );

  const modulesUnitsContent = (
    <div className="grid items-start gap-4 xl:grid-cols-[1.15fr_0.85fr]">
      <div className="min-w-0 space-y-4">
        {isSuperadmin ? (
          <Card className="haloui-card p-5">
            <div className="mb-3.5">
              <h3 className="text-[14px] font-semibold tracking-tight">
                {dict.settings.modules}
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                {dict.settings.modulesDesc}
              </p>
            </div>

            <form action={saveFeatureFlagsAction} className="space-y-3.5">
              {(["commercial", "caisse", "rh", "multientite", "systeme"] as const).map(
                (catKey) => {
                  const categoryFeatures = FEATURE_TOGGLE_DEFINITIONS.filter(
                    (f) => f.category === catKey
                  );
                  if (!categoryFeatures.length) return null;
                  const meta = CATEGORY_META[catKey];

                  return (
                    <div
                      key={catKey}
                      className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--border)] pb-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                          {isAr ? meta.ar : meta.fr}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--muted-strong)] tabular-nums">
                          {meta.badge}
                        </span>
                      </div>

                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {categoryFeatures.map((feature) => {
                          const localizedMeta =
                            isAr && FEATURE_LOCALES_AR[feature.key]
                              ? FEATURE_LOCALES_AR[feature.key]
                              : {
                                  label: feature.label,
                                  description: feature.description,
                                };

                          return (
                            <label
                              key={feature.key}
                              className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-2 transition hover:border-[var(--border-strong)]"
                            >
                              <input
                                type="checkbox"
                                name={feature.key}
                                value="1"
                                defaultChecked={featureFlags[feature.key]}
                                className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]"
                              />
                              <span className="min-w-0">
                                <span className="block text-[12.5px] font-medium text-[var(--foreground)]">
                                  {localizedMeta.label}
                                </span>
                                <span className="block text-[11px] leading-snug text-[var(--muted)]">
                                  {localizedMeta.description}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
              )}
              <div className="pt-1">
                <SubmitButton className="motion-press w-full sm:w-auto">
                  {dict.settings.saveModules}
                </SubmitButton>
              </div>
            </form>
          </Card>
        ) : isAdmin ? (
          <Card className="haloui-card p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight">
                  {dict.settings.modules}
                </h3>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                  {isAr
                    ? "قائمة الوحدات والميزات المندرجة ضمن اشتراككم الحالي."
                    : "Modules inclus dans votre abonnement."}
                </p>
              </div>
              <StatusPill
                label={isAr ? "رخصة Haloui" : "Licence active"}
                tone="info"
              />
            </div>

            <div className="space-y-3">
              {(["commercial", "caisse", "rh", "multientite", "systeme"] as const).map(
                (catKey) => {
                  const categoryFeatures = FEATURE_TOGGLE_DEFINITIONS.filter(
                    (f) => f.category === catKey
                  );
                  if (!categoryFeatures.length) return null;
                  const meta = CATEGORY_META[catKey];

                  return (
                    <div
                      key={catKey}
                      className="space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] p-3"
                    >
                      <div className="border-b border-[var(--border)] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                        {isAr ? meta.ar : meta.fr}
                      </div>

                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {categoryFeatures.map((feature) => {
                          const isEnabled = featureFlags[feature.key];
                          const localizedMeta =
                            isAr && FEATURE_LOCALES_AR[feature.key]
                              ? FEATURE_LOCALES_AR[feature.key]
                              : {
                                  label: feature.label,
                                  description: feature.description,
                                };

                          return (
                            <div
                              key={feature.key}
                              className={cn(
                                "flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[12px]",
                                isEnabled
                                  ? "border-[var(--border)] bg-[var(--card)]"
                                  : "border-[var(--border)] bg-[var(--surface-soft)] opacity-60"
                              )}
                            >
                              <span className="truncate font-medium text-[var(--foreground)]">
                                {localizedMeta.label}
                              </span>
                              {isEnabled ? (
                                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {isAr ? "مفعل" : "Actif"}
                                </span>
                              ) : (
                                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--muted)]">
                                  <Lock className="h-3 w-3" />
                                  {isAr ? "غير مدرج" : "Inactif"}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </Card>
        ) : null}
      </div>

      <div className="min-w-0 space-y-4">
        {isSuperadmin || isAdmin ? (
          <Card className="haloui-card p-5">
            <div className="mb-3.5 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight">
                  {isAr
                    ? "وحدات قياس المنتجات والسلعة"
                    : "Unités de mesure des produits"}
                </h3>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                  {isAr
                    ? "تحديد وتخصيص وحدات البيع والمخزون المتاحة في الكتالوج والوثائق."
                    : "Unités disponibles dans le catalogue et les documents."}
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-strong)] tabular-nums">
                {productUnits.length} {isAr ? "وحدات" : "unités"}
              </span>
            </div>
            <ProductUnitsEditor initialUnits={productUnits} />
          </Card>
        ) : null}

        {isSuperadmin && portalSyncSettings ? (
          <PortalSyncCard initialSettings={portalSyncSettings} locale={locale} />
        ) : null}
      </div>
    </div>
  );

  const systemContent = (
    <div className="grid items-start gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <div className="min-w-0 space-y-4">
        {isSuperadmin || isAdmin ? (
          <Card className="haloui-card p-5">
            <div className="mb-3.5">
              <h3 className="text-[14px] font-semibold tracking-tight">
                {dict.settings.backups}
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                {dict.settings.backupsDesc}
              </p>
            </div>

            <div className="space-y-3.5">
              <div className="grid gap-2 sm:grid-cols-2">
                <a href="/api/export?format=xlsx" className={downloadLinkClass()}>
                  {dict.settings.excelExport}
                </a>
                <a href="/api/export?format=sqlite" className={downloadLinkClass()}>
                  {dict.settings.sqliteExport}
                </a>
                <a href="/api/export?format=sql" className={downloadLinkClass()}>
                  {dict.settings.sqlExport}
                </a>
                <form action={manualBackupAction}>
                  <Button type="submit" variant="secondary" className="w-full">
                    {dict.settings.backupNow}
                  </Button>
                </form>
              </div>

              <div className="space-y-2">
                <p className="text-[11.5px] font-medium text-[var(--muted)]">
                  {dict.settings.quickCsv}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <a
                    href="/api/export?format=csv&dataset=clients"
                    className={downloadLinkClass()}
                  >
                    {dict.settings.csvClients}
                  </a>
                  <a
                    href="/api/export?format=csv&dataset=produits"
                    className={downloadLinkClass()}
                  >
                    {dict.settings.csvProducts}
                  </a>
                  <a
                    href="/api/export?format=csv&dataset=documents"
                    className={downloadLinkClass()}
                  >
                    {dict.settings.csvDocuments}
                  </a>
                  <a
                    href="/api/export?format=csv&dataset=document_items"
                    className={downloadLinkClass()}
                  >
                    {dict.settings.csvLines}
                  </a>
                  <a
                    href="/api/export?format=csv&dataset=employes"
                    className={downloadLinkClass()}
                  >
                    {dict.settings.csvPersonnel}
                  </a>
                  <a
                    href="/api/export?format=csv&dataset=chiffre_affaires"
                    className={downloadLinkClass()}
                  >
                    {dict.settings.csvRevenue}
                  </a>
                </div>
              </div>

              <div className="break-all rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2.5 text-[11.5px] text-[var(--muted)]">
                <div>
                  {dict.settings.currentDb} {DB_PATH}
                </div>
                <div className="mt-1">
                  {dict.settings.backupFolder} {BACKUP_DIR}
                </div>
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      <div className="min-w-0 space-y-4">
        <Card className="haloui-card p-5">
          <div className="mb-3">
            <h3 className="text-[14px] font-semibold tracking-tight">
              {dict.settings.systemInfo}
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">
              {dict.settings.systemInfoDesc}
            </p>
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2.5 text-[12.5px]">
            <p className="font-medium tabular-nums">
              {dict.settings.currentVersion} {APP_VERSION}
            </p>
            <p className="mt-1 text-[11.5px] text-[var(--muted)]">
              {dict.settings.systemPurpose}
            </p>
          </div>
        </Card>

        {isSuperadmin ? (
          <Card className="haloui-card p-5">
            <div className="mb-3">
              <h3 className="text-[14px] font-semibold tracking-tight text-[var(--danger)]">
                {dict.settings.dangerZone}
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                {dict.settings.dangerZoneDesc}
              </p>
            </div>

            <div className="space-y-3 rounded-md border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 py-3">
              <div className="text-[12.5px] text-[var(--danger)]">
                {dict.settings.dangerWarning}
              </div>
              <form action={resetBusinessDataAction}>
                <ConfirmSubmitButton
                  type="submit"
                  variant="danger"
                  className="w-full"
                  message={dict.settings.confirmResetMessage}
                >
                  {dict.settings.resetDatabase}
                </ConfirmSubmitButton>
              </form>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );

  const tabs: ParametresTabItem[] = [
    {
      id: "general",
      label: isAr ? "عام" : "Général",
      content: generalContent,
    },
    ...(featureFlags.multi_branches
      ? [
          {
            id: "magasins",
            label: isAr
              ? `المحلات (${branches.length})`
              : `Magasins (${branches.length})`,
            content: branchesContent,
          },
        ]
      : []),
    {
      id: "apparence",
      label: isAr ? "المظهر" : "Apparence",
      content: appearanceContent,
    },
    ...(isSuperadmin || isAdmin
      ? [
          {
            id: "modules",
            label: isAr ? "الوحدات" : "Modules & Unités",
            content: modulesUnitsContent,
          },
        ]
      : []),
    ...(isSuperadmin || (isAdmin && featureFlags.attestations)
      ? [
          {
            id: "attestations",
            label: isAr ? "الشواهد" : "Attestations",
            content: <AttestationTemplateEditor initialValues={company} />,
          },
        ]
      : []),
    ...(isSuperadmin || (isAdmin && featureFlags.relances)
      ? [
          {
            id: "relances",
            label: isAr ? "التذكيرات" : "Relances",
            content: <RelancesSettingsPanel initialSettings={relanceSettings} />,
          },
        ]
      : []),
    {
      id: "systeme",
      label: isAr ? "النظام" : "Système",
      content: systemContent,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeading title={dict.settings.title} description={pageDescription} />
      <ParametresTabs tabs={tabs} defaultTab="general" />
    </div>
  );
}
