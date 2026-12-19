"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Divider, Menu, Tooltip } from "@mantine/core";
import { useDisclosure, useLocalStorage } from "@mantine/hooks";
import {
  ChevronDown,
  LogOut,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
  X,
} from "lucide-react";

import { CommandPalette } from "@/components/command-palette";
import { CompanySwitcher } from "@/components/company-switcher";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SidebarNav } from "@/components/sidebar-nav";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CompanyRecord, FeatureFlags, Role, ThemeSettings } from "@/lib/types";

export function AppShell({
  children,
  companyName,
  companies = [],
  activeCompanyId = 1,
  userName,
  userRole,
  logoPath,
  featureFlags,
}: {
  children: React.ReactNode;
  companyName: string;
  companies?: CompanyRecord[];
  activeCompanyId?: number;
  userName: string;
  userRole: Role;
  logoPath: string;
  featureFlags: FeatureFlags;
  themeSettings?: ThemeSettings;
}) {
  const { t, locale, isRtl } = useTranslation();
  const pathname = usePathname();
  const isAr = locale === "ar";
  const [mobileOpened, { toggle, close }] = useDisclosure(false);
  const [desktopCollapsed, setDesktopCollapsed] = useLocalStorage<boolean>({
    key: "app-sidebar-collapsed",
    defaultValue: false,
    getInitialValueInEffect: true,
  });

  const roleLabel =
    userRole === "superadmin"
      ? isAr ? "المسؤول العام" : "Superadmin"
      : userRole === "admin"
        ? isAr ? "مدير النظام" : "Administrateur"
        : isAr ? "مستخدم" : "Utilisateur";

  const logoSrc =
    !logoPath || logoPath.startsWith("/assets/logo")
      ? "/assets/brand-icon.svg"
      : logoPath;

  const collapseLabel = desktopCollapsed
    ? isAr ? "تكبير القائمة" : "Agrandir le menu"
    : isAr ? "تصغير القائمة" : "Réduire le menu";

  if (pathname === "/pos" || pathname?.startsWith("/pos/")) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Mobile Backdrop */}
      {mobileOpened ? (
        <div
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px] lg:hidden"
          onClick={close}
          aria-hidden="true"
        />
      ) : null}

      {/* Docked Sidebar */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 z-50 flex flex-col border-e border-[var(--sidebar-border,var(--border))] bg-[var(--sidebar-bg)] transition-transform duration-200 ease-out lg:translate-x-0",
          isRtl ? "right-0" : "left-0",
          desktopCollapsed ? "lg:w-[64px]" : "lg:w-[236px]",
          "w-[236px]",
          mobileOpened
            ? "translate-x-0"
            : isRtl
              ? "translate-x-full lg:translate-x-0"
              : "-translate-x-full lg:translate-x-0",
        )}
      >
        {/* Brand Row (aligned with top header height: 56px) */}
        <div
          className={cn(
            "flex h-[52px] shrink-0 items-center border-b border-[var(--sidebar-border,var(--border))]",
            desktopCollapsed ? "justify-center px-2" : "justify-between px-3.5",
          )}
        >
          <Link
            href="/dashboard"
            onClick={close}
            className={cn(
              "flex min-w-0 items-center gap-2.5",
              desktopCollapsed && "justify-center",
            )}
          >
            <Image
              src={logoSrc}
              alt={companyName}
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-lg object-contain"
            />
            {!desktopCollapsed ? (
              <span className="truncate text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--sidebar-fg,var(--foreground))]">
                {companyName}
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={close}
            aria-label="Fermer le menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sidebar-muted,var(--muted))] hover:bg-[var(--sidebar-hover,var(--surface-soft))] lg:hidden"
          >
            <X size={16} strokeWidth={1.7} />
          </button>
        </div>

        {/* Dynamic Grouped Navigation */}
        <SidebarNav
          userRole={userRole}
          featureFlags={featureFlags}
          onNavigate={close}
          collapsed={desktopCollapsed}
        />

        {/* Bottom Collapse Trigger (Desktop) */}
        <div className="hidden shrink-0 border-t border-[var(--sidebar-border,var(--border))] p-2 lg:block">
          <Tooltip
            label={collapseLabel}
            position={isRtl ? "left" : "right"}
            disabled={!desktopCollapsed}
            withArrow
          >
            <button
              type="button"
              onClick={() => setDesktopCollapsed(!desktopCollapsed)}
              aria-label={collapseLabel}
              className={cn(
                "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[12.5px] font-medium text-[var(--sidebar-muted,var(--muted))] transition-colors duration-150 hover:bg-[var(--sidebar-hover,var(--surface-soft))] hover:text-[var(--sidebar-fg,var(--foreground))]",
                desktopCollapsed && "justify-center px-0",
              )}
            >
              {desktopCollapsed ? (
                <PanelLeftOpen size={16} strokeWidth={1.6} />
              ) : (
                <>
                  <PanelLeftClose size={16} strokeWidth={1.6} />
                  <span className="truncate">{collapseLabel}</span>
                </>
              )}
            </button>
          </Tooltip>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200 ease-out",
          isRtl
            ? desktopCollapsed ? "lg:pr-[64px]" : "lg:pr-[236px]"
            : desktopCollapsed ? "lg:pl-[64px]" : "lg:pl-[236px]",
        )}
      >
        {/* Slim Sticky Top Header (52px) */}
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--card)]/95 px-4 backdrop-blur-sm lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={toggle}
              aria-label="Ouvrir le menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--surface-soft)] lg:hidden"
            >
              <MenuIcon size={16} strokeWidth={1.7} />
            </button>

            {featureFlags.multi_societes ? (
              <CompanySwitcher companies={companies} activeCompanyId={activeCompanyId} />
            ) : (
              <span className="truncate text-sm font-medium text-[var(--foreground)] lg:hidden">
                {companyName}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <CommandPalette />

            {featureFlags.multi_langue ? (
              <LanguageSwitcher variant="button" size="xs" />
            ) : null}

            <Menu position={isRtl ? "bottom-start" : "bottom-end"} shadow="md" width={210} offset={8}>
              <Menu.Target>
                <button
                  type="button"
                  className="flex h-8.5 items-center gap-2 rounded-[7px] border border-[var(--border-strong)] bg-[var(--card)] px-2 text-start shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-colors duration-150 hover:bg-[var(--surface-soft)] active:scale-[0.98]"
                >
                  <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[10.5px] font-semibold text-[var(--accent-foreground)]">
                    {userName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[140px] truncate text-[12px] font-medium text-[var(--foreground)] sm:inline">
                    {userName}
                  </span>
                  <ChevronDown size={13} strokeWidth={1.7} className="hidden text-[var(--muted)] sm:inline" />
                </button>
              </Menu.Target>

              <Menu.Dropdown>
                <Menu.Label>
                  <div className="text-xs font-semibold text-[var(--foreground)]">{userName}</div>
                  <div className="text-[11px] font-normal text-[var(--muted)]">{roleLabel}</div>
                </Menu.Label>
                <Divider my={4} />
                <Menu.Item component={Link} href="/profil" leftSection={<User size={15} strokeWidth={1.6} />}>
                  {t.nav.profile}
                </Menu.Item>
                <Menu.Item component={Link} href="/parametres" leftSection={<Settings size={15} strokeWidth={1.6} />}>
                  {t.nav.parametres}
                </Menu.Item>
                <Divider my={4} />
                <Menu.Item
                  color="red"
                  leftSection={<LogOut size={15} strokeWidth={1.6} />}
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  {t.nav.logout}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 lg:px-6 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
