"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BadgePercent,
  BellRing,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  Clock,
  Coins,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  HandCoins,
  Kanban,
  Landmark,
  Layers,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Package,
  Palette,
  PieChart,
  QrCode,
  Receipt,
  ReceiptText,
  ScanBarcode,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  TrendingUp,
  Truck,
  UserRound,
  Users,
  Award,
} from "lucide-react";
import { Menu, Tooltip } from "@mantine/core";

import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { FeatureFlags, Role } from "@/lib/types";

type NavItemDef = {
  href: string;
  labelFr: string;
  labelAr: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  feature?: keyof FeatureFlags;
  superadminOnly?: boolean;
};

type NavGroupDef = {
  id: string;
  labelFr: string;
  labelAr: string;
  alwaysOpen?: boolean;
  items: NavItemDef[];
};

const NAV_GROUPS: NavGroupDef[] = [
  {
    id: "main",
    labelFr: "Principal",
    labelAr: "الرئيسية",
    alwaysOpen: true,
    items: [
      { href: "/dashboard", labelFr: "Tableau de bord", labelAr: "لوحة القيادة", icon: LayoutDashboard },
      { href: "/devis", labelFr: "Devis", labelAr: "الدوڤيات", icon: FileText, feature: "devis" },
      { href: "/factures", labelFr: "Factures", labelAr: "الفواتير", icon: Receipt, feature: "factures" },
      { href: "/chiffre-affaires", labelFr: "Caisse & CA", labelAr: "لاكيس", icon: TrendingUp, feature: "chiffre_affaires" },
      { href: "/pos", labelFr: "Caisse tactile", labelAr: "نقطة البيع", icon: Store, feature: "caisse_tactile_pos" },
    ],
  },
  {
    id: "stock",
    labelFr: "Bons & Stock",
    labelAr: "البونات والمخزون",
    items: [
      { href: "/bons-livraison", labelFr: "Bons de livraison", labelAr: "بونات التوصيل", icon: Truck, feature: "bons_livraison" },
      { href: "/bons-sortie", labelFr: "Bons de sortie", labelAr: "بونات الخروج", icon: FileSpreadsheet, feature: "bons_sortie" },
      { href: "/bons-commande", labelFr: "Bons de commande", labelAr: "بونات الطلب", icon: ClipboardList, feature: "bons_commande" },
      { href: "/transferts", labelFr: "Transferts stock", labelAr: "تحويلات المخزون", icon: ArrowLeftRight, feature: "transferts_stock" },
      { href: "/inventaires", labelFr: "Inventaires", labelAr: "الجرد", icon: ScanBarcode, feature: "inventaires_stock" },
      { href: "/lots-series", labelFr: "Lots & DLC", labelAr: "الدفعات والصلاحية", icon: Boxes, feature: "lots_series" },
      { href: "/reapprovisionnement", labelFr: "Réapprovisionnement", labelAr: "إعادة التموين", icon: ShoppingCart, feature: "reappro_intelligent" },
      { href: "/emplacements", labelFr: "Emplacements WMS", labelAr: "المواقع", icon: MapPin, feature: "wms_emplacements" },
      { href: "/nomenclatures", labelFr: "Nomenclatures & Kits", labelAr: "التصنيع والتركيب", icon: Layers, feature: "nomenclatures_fabrication" },
      { href: "/etiquettes", labelFr: "Étiquettes & Codes", labelAr: "الملصقات والباركود", icon: QrCode, feature: "etiquettes_codes_barres" },
    ],
  },
  {
    id: "finance",
    labelFr: "Ventes & Finance",
    labelAr: "المبيعات والمالية",
    items: [
      { href: "/abonnements", labelFr: "Abonnements", labelAr: "الاشتراكات", icon: CalendarClock, feature: "abonnements" },
      { href: "/relances", labelFr: "Relances impayés", labelAr: "التذكيرات", icon: BellRing, feature: "relances" },
      { href: "/opportunites", labelFr: "Pipeline CRM", labelAr: "فرص البيع", icon: Kanban, feature: "crm_opportunites" },
      { href: "/grilles-tarifaires", labelFr: "Grilles tarifaires", labelAr: "جداول الأسعار", icon: BadgePercent, feature: "grilles_tarifaires" },
      { href: "/commissions", labelFr: "Commissions", labelAr: "العمولات", icon: Award, feature: "commissions_vendeurs" },
      { href: "/rapprochement-bancaire", labelFr: "Rapprochement", labelAr: "المطابقة البنكية", icon: Landmark, feature: "rapprochement_bancaire" },
      { href: "/devises", labelFr: "Devises & change", labelAr: "العملات", icon: Coins, feature: "multi_devises" },
      { href: "/marge-rentabilite", labelFr: "Marge & rentabilité", labelAr: "الهامش والربحية", icon: PieChart, feature: "marge_rentabilite" },
      { href: "/declaration-tva", labelFr: "Déclaration TVA", labelAr: "إقرار الضريبة", icon: FileCheck2, feature: "declaration_tva" },
      { href: "/messagerie", labelFr: "Messagerie", labelAr: "المراسلات", icon: MessageSquare, feature: "messagerie" },
    ],
  },
  {
    id: "hr",
    labelFr: "Équipe & RH",
    labelAr: "الفريق والموارد",
    items: [
      { href: "/personnel", labelFr: "Personnel", labelAr: "المستخدمين", icon: Users, feature: "personnel" },
      { href: "/pointeuse", labelFr: "Pointeuse", labelAr: "الحضور", icon: Clock, feature: "pointeuse" },
      { href: "/conges", labelFr: "Congés & absences", labelAr: "الإجازات", icon: CalendarCheck, feature: "conges" },
      { href: "/paie", labelFr: "Paie & prêts", labelAr: "الأجور والقروض", icon: HandCoins, feature: "paie" },
      { href: "/notes-frais", labelFr: "Notes de frais", labelAr: "المصاريف", icon: ReceiptText, feature: "notes_frais" },
    ],
  },
  {
    id: "system",
    labelFr: "Répertoire & Système",
    labelAr: "الدليل والنظام",
    items: [
      { href: "/produits", labelFr: "Produits", labelAr: "المنتوجات", icon: Package, feature: "produits" },
      { href: "/clients", labelFr: "Clients", labelAr: "الكليان", icon: UserRound, feature: "clients" },
      { href: "/fournisseurs", labelFr: "Fournisseurs", labelAr: "الموردين", icon: Building2, feature: "fournisseurs" },
      { href: "/utilisateurs", labelFr: "Utilisateurs", labelAr: "الحسابات", icon: ShieldCheck, feature: "utilisateurs", superadminOnly: true },
      { href: "/design-system", labelFr: "Design system", labelAr: "نظام التصميم", icon: Palette },
      { href: "/parametres", labelFr: "Paramètres", labelAr: "الإعدادات", icon: SlidersHorizontal },
    ],
  },
];

function isItemVisible(item: NavItemDef, flags: FeatureFlags, role: Role) {
  if (item.superadminOnly && role !== "superadmin") return false;
  if (item.feature && !flags[item.feature]) return false;
  return true;
}

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({
  userRole,
  featureFlags,
  onNavigate,
  collapsed = false,
}: {
  userRole: Role;
  featureFlags: FeatureFlags;
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { locale, isRtl } = useTranslation();
  const isAr = locale === "ar";

  const visibleGroups = React.useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => isItemVisible(item, featureFlags, userRole)),
      })).filter((group) => group.items.length > 0),
    [featureFlags, userRole],
  );

  // Track open collapsible groups; auto-open any group containing the active route
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { main: true, stock: false, finance: false, hr: false, system: true };
    for (const group of NAV_GROUPS) {
      if (group.items.some((item) => isRouteActive(pathname, item.href))) {
        initial[group.id] = true;
      }
    }
    return initial;
  });

  React.useEffect(() => {
    for (const group of visibleGroups) {
      if (group.items.some((item) => isRouteActive(pathname, item.href))) {
        setOpenGroups((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }));
      }
    }
  }, [pathname, visibleGroups]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (collapsed) {
    return (
      <nav className="flex flex-1 flex-col items-center gap-1 overflow-y-auto px-2 py-3">
        {visibleGroups.map((group, groupIdx) => {
          if (group.alwaysOpen) {
            return (
              <div key={group.id} className="flex w-full flex-col items-center gap-1">
                {group.items.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  const Icon = item.icon;
                  const label = isAr ? item.labelAr : item.labelFr;
                  return (
                    <Tooltip
                      key={item.href}
                      label={label}
                      position={isRtl ? "left" : "right"}
                      withArrow
                      offset={10}
                    >
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150",
                          active
                            ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                            : "text-[var(--sidebar-muted-strong,var(--muted-strong))] hover:bg-[var(--sidebar-hover,var(--surface-soft))] hover:text-[var(--sidebar-fg,var(--foreground))]",
                        )}
                      >
                        <Icon size={17} strokeWidth={active ? 2 : 1.6} />
                      </Link>
                    </Tooltip>
                  );
                })}
              </div>
            );
          }

          const groupActive = group.items.some((item) => isRouteActive(pathname, item.href));
          const FirstIcon = group.items[0].icon;
          const groupLabel = isAr ? group.labelAr : group.labelFr;

          return (
            <React.Fragment key={group.id}>
              {groupIdx > 0 ? <div className="my-1.5 h-px w-6 bg-[var(--sidebar-border,var(--border))]" /> : null}
              <Menu position={isRtl ? "left-start" : "right-start"} shadow="md" offset={10} width={210}>
                <Menu.Target>
                  <button
                    type="button"
                    aria-label={groupLabel}
                    title={groupLabel}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150",
                      groupActive
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "text-[var(--sidebar-muted-strong,var(--muted-strong))] hover:bg-[var(--sidebar-hover,var(--surface-soft))] hover:text-[var(--sidebar-fg,var(--foreground))]",
                    )}
                  >
                    <FirstIcon size={17} strokeWidth={1.6} />
                  </button>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>{groupLabel}</Menu.Label>
                  {group.items.map((item) => {
                    const active = isRouteActive(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <Menu.Item
                        key={item.href}
                        component={Link}
                        href={item.href}
                        onClick={onNavigate}
                        leftSection={<Icon size={15} strokeWidth={1.6} />}
                        style={{
                          fontWeight: active ? 600 : 400,
                          color: active ? "var(--accent)" : undefined,
                          backgroundColor: active ? "var(--accent-soft)" : undefined,
                        }}
                      >
                        {isAr ? item.labelAr : item.labelFr}
                      </Menu.Item>
                    );
                  })}
                </Menu.Dropdown>
              </Menu>
            </React.Fragment>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex flex-1 flex-col gap-3 overflow-y-auto px-2.5 py-3">
      {visibleGroups.map((group) => {
        const isOpen = Boolean(group.alwaysOpen || openGroups[group.id]);
        const groupActive = group.items.some((item) => isRouteActive(pathname, item.href));
        const groupLabel = isAr ? group.labelAr : group.labelFr;

        return (
          <div key={group.id} className="flex flex-col gap-0.5">
            {group.alwaysOpen ? (
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--sidebar-muted,var(--muted))]">
                {groupLabel}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={cn(
                  "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors duration-150",
                  groupActive
                    ? "text-[var(--sidebar-fg,var(--foreground))]"
                    : "text-[var(--sidebar-muted,var(--muted))] hover:bg-[var(--sidebar-hover,var(--surface-soft))] hover:text-[var(--sidebar-fg,var(--foreground))]",
                )}
              >
                <span className="truncate">{groupLabel}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="tabular-nums-lining text-[10.5px] opacity-70">
                    {group.items.length}
                  </span>
                  <ChevronDown
                    size={13}
                    strokeWidth={1.7}
                    className={cn(
                      "transition-transform duration-150",
                      isOpen ? "rotate-0" : isRtl ? "rotate-90" : "-rotate-90",
                    )}
                  />
                </span>
              </button>
            )}

            <div className="sidebar-accordion" data-open={isOpen ? "true" : "false"}>
              <div className="sidebar-accordion-inner flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  const Icon = item.icon;
                  const label = isAr ? item.labelAr : item.labelFr;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      tabIndex={isOpen ? undefined : -1}
                      onClick={onNavigate}
                      className={cn(
                        "flex h-[32px] items-center gap-2.5 rounded-[7px] px-2.5 text-[12.5px] transition-colors duration-140",
                        active
                          ? "bg-[var(--accent)] font-medium text-[var(--accent-foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.14)]"
                          : "font-normal text-[var(--sidebar-muted-strong,var(--muted-strong))] hover:bg-[var(--sidebar-hover,var(--surface-soft))] hover:text-[var(--sidebar-fg,var(--foreground))]",
                      )}
                    >
                      <Icon
                        size={15}
                        strokeWidth={active ? 1.85 : 1.75}
                        className={cn(
                          "shrink-0",
                          active
                            ? "text-[var(--accent-foreground)]"
                            : "text-[var(--sidebar-muted,var(--muted))]",
                        )}
                      />
                      <span className="truncate">{label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
