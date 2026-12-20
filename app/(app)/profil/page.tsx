import {
  changeUserPasswordAction,
  saveThemeSettingsAction,
  updateProfileInfoAction,
} from "@/app/actions";
import { StatusPill } from "@/components/app-ui/status-pill";
import { PageHeading } from "@/components/page-heading";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAuth } from "@/lib/auth";
import { getActiveCompany } from "@/lib/company";
import { getThemeSettings, getUserAuditLogs, getUserById } from "@/lib/data";
import { getServerLocale } from "@/lib/i18n/server";
import { formatDateLong } from "@/lib/utils";
import {
  Building2,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  Mail,
  Palette,
  Phone,
  ShieldCheck,
  User,
  UserCheck,
} from "lucide-react";

function formatAuditAction(action: string, isAr: boolean) {
  const key = action.toUpperCase();
  if (key === "CREATE") return isAr ? "إنشاء" : "Création";
  if (key === "UPDATE") return isAr ? "تعديل" : "Modification";
  if (key === "DELETE") return isAr ? "حذف" : "Suppression";
  if (key === "LOGIN") return isAr ? "تسجيل الدخول" : "Connexion";
  return action;
}

function formatAuditEntity(entityType: string, entityId: string | number | null | undefined, isAr: boolean) {
  const mapFr: Record<string, string> = {
    document: "Document",
    documents: "Document",
    client: "Client",
    clients: "Client",
    produit: "Produit",
    produits: "Produit",
    user: "Utilisateur",
    users: "Utilisateur",
    company: "Société",
    settings: "Paramètres",
  };
  const label = isAr ? entityType : mapFr[entityType.toLowerCase()] || entityType;
  return entityId ? `${label} #${entityId}` : label;
}

export default async function ProfilPage() {
  const session = await requireAuth();
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  const user = getUserById(session.user.id);
  const company = await getActiveCompany();
  const themeSettings = getThemeSettings();
  const auditLogs = getUserAuditLogs(session.user.id, 8);

  const roleMeta =
    session.user.role === "superadmin"
      ? {
          label: isAr ? "المسؤول العام" : "Super administrateur",
          tone: "info" as const,
          icon: ShieldCheck,
        }
      : session.user.role === "admin"
        ? {
            label: isAr ? "مدير الشركة" : "Administrateur",
            tone: "info" as const,
            icon: Building2,
          }
        : {
            label: isAr ? "مستخدم" : "Utilisateur",
            tone: "neutral" as const,
            icon: User,
          };

  const RoleIcon = roleMeta.icon;
  const displayName = user?.full_name || session.user.name || session.user.username;
  const initialLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="space-y-4">
      <PageHeading
        title={isAr ? "الملف الشخصي" : "Mon profil"}
        description={
          isAr
            ? "إدارة بياناتك الشخصية، الأمان وتفضيلات العرض."
            : "Informations personnelles, sécurité et préférences d'affichage."
        }
      />

      {/* Identity Overview Card */}
      <section className="haloui-card motion-enter p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[18px] font-semibold text-[var(--accent-foreground)]">
              {initialLetter}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
                  {displayName}
                </h2>
                <StatusPill label={roleMeta.label} tone={roleMeta.tone} />
                <StatusPill label={isAr ? "حساب نشط" : "Compte actif"} tone="success" />
              </div>

              <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--muted)]">
                <span>@{user?.username || session.user.username}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {company.name}
                </span>
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--border)] pt-3 text-[12px] text-[var(--muted)] sm:border-t-0 sm:pt-0">
            {isAr ? "عضو منذ" : "Membre depuis le"}{" "}
            <span className="font-medium text-[var(--foreground)] tabular-nums">
              {user?.created_at ? formatDateLong(user.created_at) : "18 décembre 2026"}
            </span>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Card 1: Personal Info */}
          <section className="haloui-card motion-enter p-4 sm:p-5">
            <div className="flex items-center gap-3 border-b border-[var(--border)] pb-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                  {isAr ? "المعلومات الشخصية" : "Informations personnelles"}
                </h3>
                <p className="text-[12px] text-[var(--muted)]">
                  {isAr
                    ? "تحديث الاسم الكامل، البريد الإلكتروني والهاتف."
                    : "Nom complet, adresse e-mail et téléphone."}
                </p>
              </div>
            </div>

            <form action={updateProfileInfoAction} className="mt-4 space-y-3.5">
              <Field label={isAr ? "الاسم الكامل" : "Nom complet"}>
                <Input
                  name="full_name"
                  defaultValue={user?.full_name || session.user.name || ""}
                  placeholder="Ex : Mohammed Alami"
                  required
                />
              </Field>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label={isAr ? "اسم المستخدم" : "Nom d'utilisateur"}>
                  <div className="relative">
                    <Input
                      name="username_display"
                      defaultValue={user?.username || session.user.username || ""}
                      readOnly
                      className="cursor-not-allowed bg-[var(--background-alt)] pr-8 text-[var(--muted-strong)]"
                    />
                    <Lock className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  </div>
                </Field>

                <Field label={isAr ? "الصلاحية" : "Rôle d'accès"}>
                  <div className="flex h-[34px] items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--background-alt)] px-3 text-[13px] font-medium text-[var(--foreground)]">
                    <RoleIcon className="h-3.5 w-3.5 text-[var(--muted-strong)]" />
                    <span>{roleMeta.label}</span>
                  </div>
                </Field>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label={isAr ? "البريد الإلكتروني" : "Adresse e-mail"}>
                  <div className="relative">
                    <Input
                      type="email"
                      name="email"
                      defaultValue={user?.email || ""}
                      placeholder="contact@entreprise.ma"
                      className="pr-8"
                    />
                    <Mail className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  </div>
                </Field>

                <Field label={isAr ? "رقم الهاتف" : "Téléphone"}>
                  <div className="relative">
                    <Input
                      type="tel"
                      name="phone"
                      defaultValue={user?.phone || ""}
                      placeholder="06 61 00 00 00"
                      className="pr-8 tabular-nums"
                    />
                    <Phone className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                  </div>
                </Field>
              </div>

              <div className="pt-1">
                <SubmitButton className="motion-press w-full sm:w-auto">
                  {isAr ? "حفظ التغييرات" : "Enregistrer les modifications"}
                </SubmitButton>
              </div>
            </form>
          </section>

          {/* Card 2: Security & Password */}
          <section className="haloui-card motion-enter p-4 sm:p-5">
            <div className="flex items-center gap-3 border-b border-[var(--border)] pb-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                  {isAr ? "الأمان وكلمة المرور" : "Sécurité et mot de passe"}
                </h3>
                <p className="text-[12px] text-[var(--muted)]">
                  {isAr
                    ? "تغيير كلمة المرور الخاصة بحسابك (6 أحرف على الأقل)."
                    : "Modifiez votre mot de passe d'accès (minimum 6 caractères)."}
                </p>
              </div>
            </div>

            <form action={changeUserPasswordAction} className="mt-4 space-y-3.5">
              <Field label={isAr ? "كلمة المرور الحالية" : "Mot de passe actuel"}>
                <Input
                  type="password"
                  name="current_password"
                  placeholder="••••••••••••"
                  required
                />
              </Field>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label={isAr ? "كلمة المرور الجديدة" : "Nouveau mot de passe"}>
                  <Input
                    type="password"
                    name="new_password"
                    placeholder="Minimum 6 caractères"
                    minLength={6}
                    required
                  />
                </Field>

                <Field label={isAr ? "تأكيد كلمة المرور" : "Confirmer le mot de passe"}>
                  <Input
                    type="password"
                    name="confirm_password"
                    placeholder="Minimum 6 caractères"
                    minLength={6}
                    required
                  />
                </Field>
              </div>

              <div className="pt-1">
                <SubmitButton variant="secondary" className="motion-press w-full sm:w-auto">
                  {isAr ? "تحديث كلمة المرور" : "Mettre à jour le mot de passe"}
                </SubmitButton>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Card 3: Display Preferences */}
          <section className="haloui-card motion-enter p-4 sm:p-5">
            <div className="flex items-center gap-3 border-b border-[var(--border)] pb-3.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
                <Palette className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                  {isAr ? "تفضيلات العرض" : "Préférences d'affichage"}
                </h3>
                <p className="text-[12px] text-[var(--muted)]">
                  {isAr
                    ? "تخصيص كثافة الواجهة ومساحة العمل."
                    : "Densité des tableaux et de l'espace de travail."}
                </p>
              </div>
            </div>

            <form action={saveThemeSettingsAction} className="mt-4 space-y-3.5">
              <input type="hidden" name="theme_preset" value={themeSettings.preset} />
              <Field label={isAr ? "كثافة العرض" : "Densité d'affichage"}>
                <div className="grid grid-cols-2 gap-2.5">
                  <label
                    className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors ${
                      themeSettings.density === "compact"
                        ? "border-[var(--accent)] bg-[var(--accent)]/[0.04]"
                        : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="theme_density"
                      value="compact"
                      defaultChecked={themeSettings.density === "compact"}
                      className="sr-only"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-[var(--foreground)]">
                        {isAr ? "مدمج" : "Compact"}
                      </span>
                      {themeSettings.density === "compact" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                      )}
                    </div>
                    <span className="text-[11.5px] leading-snug text-[var(--muted)]">
                      {isAr ? "مناسب للإدخال السريع" : "Optimal pour la saisie rapide"}
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors ${
                      themeSettings.density === "comfortable"
                        ? "border-[var(--accent)] bg-[var(--accent)]/[0.04]"
                        : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="theme_density"
                      value="comfortable"
                      defaultChecked={themeSettings.density === "comfortable"}
                      className="sr-only"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-[var(--foreground)]">
                        {isAr ? "مريح" : "Confortable"}
                      </span>
                      {themeSettings.density === "comfortable" && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                      )}
                    </div>
                    <span className="text-[11.5px] leading-snug text-[var(--muted)]">
                      {isAr ? "مسافات أوسع للقراءة" : "Espacé pour le confort visuel"}
                    </span>
                  </label>
                </div>
              </Field>

              <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 text-[12px]">
                <div className="truncate">
                  <span className="text-[var(--muted)]">
                    {isAr ? "الشركة : " : "Société : "}
                  </span>
                  <span className="font-medium text-[var(--foreground)]">{company.name}</span>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-[var(--muted-strong)] tabular-nums">
                  ICE {company.ice || "N/A"}
                </span>
              </div>

              <div className="pt-1">
                <SubmitButton variant="secondary" className="motion-press w-full">
                  {isAr ? "تطبيق الكثافة" : "Appliquer la densité"}
                </SubmitButton>
              </div>
            </form>
          </section>

          {/* Card 4: Recent Activity */}
          <section className="haloui-card motion-enter p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                    {isAr ? "النشاط الأخير" : "Activité récente"}
                  </h3>
                  <p className="text-[12px] text-[var(--muted)]">
                    {isAr
                      ? "آخر العمليات المسجلة على حسابك."
                      : "Dernières opérations sur votre compte."}
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-strong)] tabular-nums">
                {auditLogs.length} {isAr ? "عمليات" : auditLogs.length > 1 ? "actions" : "action"}
              </span>
            </div>

            <div className="mt-3.5">
              {auditLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-[12.5px] text-[var(--muted)]">
                  <Clock className="mb-2 h-5 w-5 opacity-40" />
                  <p>{isAr ? "لا يوجد نشاط مسجل." : "Aucune activité récente."}</p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)] bg-[var(--card)]">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 text-[12px]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <StatusPill
                          label={formatAuditAction(log.action, isAr)}
                          tone={
                            log.action.toUpperCase() === "CREATE"
                              ? "success"
                              : log.action.toUpperCase() === "DELETE"
                                ? "danger"
                                : "info"
                          }
                        />
                        <span className="truncate font-medium text-[var(--foreground)]">
                          {formatAuditEntity(log.entity_type, log.entity_id, isAr)}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11.5px] text-[var(--muted)] tabular-nums">
                        {formatDateLong(log.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
