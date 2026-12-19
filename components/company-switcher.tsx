"use client";

import * as React from "react";
import { Menu } from "@mantine/core";
import { Building2, Check, ChevronDown } from "lucide-react";

import { switchActiveCompanyAction } from "@/app/actions";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CompanyRecord } from "@/lib/types";

export function CompanySwitcher({
  companies,
  activeCompanyId,
}: {
  companies: CompanyRecord[];
  activeCompanyId: number;
}) {
  const { locale, isRtl } = useTranslation();
  const isAr = locale === "ar";
  const [isPending, startTransition] = React.useTransition();
  const currentCompany = companies.find((c) => c.id === activeCompanyId) || companies[0];

  const handleSelect = (companyId: number) => {
    if (companyId === activeCompanyId) return;
    startTransition(async () => {
      await switchActiveCompanyAction(companyId);
    });
  };

  if (companies.length <= 1) {
    return (
      <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 text-xs font-medium text-[var(--foreground)]">
        <Building2 size={14} strokeWidth={1.6} className="shrink-0 text-[var(--muted)]" />
        <span className="max-w-[180px] truncate">{currentCompany?.name}</span>
      </div>
    );
  }

  return (
    <Menu shadow="md" width={260} radius="md" position={isRtl ? "bottom-end" : "bottom-start"} offset={6}>
      <Menu.Target>
        <button
          type="button"
          disabled={isPending}
          title={currentCompany?.name}
          className={cn(
            "inline-flex h-8.5 min-w-0 max-w-full items-center gap-2 rounded-[7px] border border-[var(--border-strong)] bg-[var(--card)] px-2.5 text-[12px] font-medium text-[var(--foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-colors hover:bg-[var(--surface-soft)] disabled:opacity-60",
          )}
        >
          <Building2 size={14} strokeWidth={1.6} className="shrink-0 text-[var(--muted)]" />
          <span className="max-w-[110px] truncate md:max-w-[180px] xl:max-w-[240px]">
            {currentCompany?.name}
          </span>
          <ChevronDown size={13} strokeWidth={1.7} className="shrink-0 text-[var(--muted)]" />
        </button>
      </Menu.Target>

      <Menu.Dropdown p={4}>
        <Menu.Label>{isAr ? "تغيير الشركة" : "Changer de société"}</Menu.Label>
        {companies.map((comp) => {
          const isActive = comp.id === activeCompanyId;
          return (
            <Menu.Item
              key={comp.id}
              onClick={() => handleSelect(comp.id)}
              leftSection={<Building2 size={14} strokeWidth={1.6} className="text-[var(--muted)]" />}
              rightSection={
                isActive ? <Check size={14} strokeWidth={2} className="text-[var(--accent)]" /> : null
              }
              style={{
                borderRadius: 8,
                fontWeight: isActive ? 600 : 400,
                backgroundColor: isActive ? "var(--accent-soft)" : undefined,
                color: isActive ? "var(--accent)" : undefined,
              }}
            >
              <span className="block max-w-[185px] truncate text-xs">{comp.name}</span>
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
