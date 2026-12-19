"use client";

import * as React from "react";
import { Menu } from "@mantine/core";
import { Check, Globe } from "lucide-react";

import { useTranslation, type SupportedLocale } from "@/lib/i18n";

export function LanguageSwitcher({
  variant = "button",
}: {
  variant?: "button" | "icon" | "menu-item";
  size?: "xs" | "sm" | "md";
}) {
  const { locale, setLocale, isRtl } = useTranslation();
  const [isPending, startTransition] = React.useTransition();

  const handleSelect = (newLocale: SupportedLocale) => {
    if (newLocale === locale) return;
    startTransition(async () => {
      await setLocale(newLocale);
      window.location.reload();
    });
  };

  return (
    <Menu shadow="md" width={180} position={isRtl ? "bottom-start" : "bottom-end"} radius="md" offset={6}>
      <Menu.Target>
        <button
          type="button"
          disabled={isPending}
          aria-label="Changer de langue"
          className="inline-flex h-8.5 items-center gap-1.5 rounded-[7px] border border-[var(--border-strong)] bg-[var(--card)] px-2.5 text-[12px] font-medium text-[var(--foreground)] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-colors duration-150 hover:bg-[var(--surface-soft)] active:scale-[0.98] disabled:opacity-60"
        >
          <Globe size={14} strokeWidth={1.6} className="shrink-0 text-[var(--muted)]" />
          {variant !== "icon" ? (
            <span>{locale === "ar" ? "AR" : "FR"}</span>
          ) : null}
        </button>
      </Menu.Target>

      <Menu.Dropdown p={4}>
        <Menu.Label>{locale === "ar" ? "اللغة" : "Langue"}</Menu.Label>
        <Menu.Item
          onClick={() => handleSelect("fr")}
          rightSection={locale === "fr" ? <Check size={14} strokeWidth={2} className="text-[var(--accent)]" /> : null}
          style={{
            borderRadius: 8,
            fontWeight: locale === "fr" ? 600 : 400,
            backgroundColor: locale === "fr" ? "var(--accent-soft)" : undefined,
            color: locale === "fr" ? "var(--accent)" : undefined,
          }}
        >
          Français
        </Menu.Item>
        <Menu.Item
          onClick={() => handleSelect("ar")}
          rightSection={locale === "ar" ? <Check size={14} strokeWidth={2} className="text-[var(--accent)]" /> : null}
          style={{
            borderRadius: 8,
            fontWeight: locale === "ar" ? 600 : 400,
            fontFamily: "var(--font-arabic), sans-serif",
            backgroundColor: locale === "ar" ? "var(--accent-soft)" : undefined,
            color: locale === "ar" ? "var(--accent)" : undefined,
          }}
        >
          العربية / الدارجة
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
