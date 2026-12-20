"use client";

import * as React from "react";
import { saveThemeSettingsAction } from "@/app/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { THEME_DENSITY_DEFINITIONS, THEME_PRESET_DEFINITIONS } from "@/lib/constants";
import { useTranslation } from "@/lib/i18n";
import { computeThemeCssVariables } from "@/lib/theme-utils";
import { type ThemeDensity, type ThemePreset, type ThemeSettings } from "@/lib/types";
import { CheckCircle2, ChevronDown, Palette } from "lucide-react";

const THEME_AR: Record<string, { label: string; desc: string }> = {
  "slate-minimal": { label: "رمادي أردواز كلاسيكي", desc: "خلفية بيضاء ورمادي عصري." },
  "corporate-navy": { label: "أزرق ملكي للشركات", desc: "أزرق احترافي مع تباين قوي." },
  "emerald-luxe": { label: "زمردي حديث", desc: "أخضر مالي هادئ ومستقر." },
  "indigo-royal": { label: "إنديجو ملكي", desc: "درجات بنفسجية عصرية." },
  "crimson-executive": { label: "عنابي للإدارة", desc: "أحمر داكن مميز للإدارة." },
  "ocean-cyan": { label: "أزرق محيطي", desc: "أزرق بحري مع سيان منعش." },
  "sunset-amber": { label: "نحاسي دافئ", desc: "ألوان ترابية ودافئة." },
  "violet-plum": { label: "بنفسجي مميز", desc: "درجات إبداعية هادئة." },
  "monochrome-black": { label: "أبيض وأسود رسمي", desc: "بسيط وواضح عالي التباين." },
  "olive-ledger": { label: "زيتوني كلاسيكي", desc: "طابع محاسبي ومكتبي هادئ." },
  "haloui-classic": { label: "عنبري دافئ", desc: "ألوان ذهبية وعنبرية." },
  "dark-executive": { label: "الوضع الليلي", desc: "تصميم داكن مريح للعين." },
  custom: { label: "ألوان مخصصة", desc: "اختر ألوان هويتك البصرية بدقة." },
};

const DENSITY_FR: Record<string, { label: string; desc: string }> = {
  compact: { label: "Compact", desc: "Optimal pour la saisie rapide" },
  comfortable: { label: "Confortable", desc: "Espacé pour le confort visuel" },
};

const DENSITY_AR: Record<string, { label: string; desc: string }> = {
  compact: { label: "مدمج", desc: "مناسب للإدخال السريع" },
  comfortable: { label: "مريح", desc: "مسافات أوسع للقراءة" },
};

const QUICK_BRAND_PRESETS = [
  {
    name: "Station-service",
    accent: "#eab308",
    accentSoft: "#fef9c3",
    sidebarBg: "#0f172a",
    background: "#f8fafc",
  },
  {
    name: "Transport & BTP",
    accent: "#ea580c",
    accentSoft: "#ffedd5",
    sidebarBg: "#1e293b",
    background: "#f8fafc",
  },
  {
    name: "Santé",
    accent: "#10b981",
    accentSoft: "#d1fae5",
    sidebarBg: "#ffffff",
    background: "#f8fafc",
  },
  {
    name: "Finance",
    accent: "#2563eb",
    accentSoft: "#dbeafe",
    sidebarBg: "#0f172a",
    background: "#f8fafc",
  },
  {
    name: "Prestige",
    accent: "#d97706",
    accentSoft: "#fef3c7",
    sidebarBg: "#09090b",
    background: "#fafaf9",
  },
  {
    name: "Tech",
    accent: "#7c3aed",
    accentSoft: "#ede9fe",
    sidebarBg: "#18181b",
    background: "#f8fafc",
  },
];

export function ThemeSelectorForm({ initialSettings }: { initialSettings: ThemeSettings }) {
  const { t, locale } = useTranslation();
  const isAr = locale === "ar";
  const [currentPreset, setCurrentPreset] = React.useState<ThemePreset>(initialSettings.preset);
  const [currentDensity, setCurrentDensity] = React.useState<ThemeDensity>(initialSettings.density);
  const [applied, setApplied] = React.useState(false);

  const [customAccent, setCustomAccent] = React.useState<string>(
    initialSettings.customColors?.accent || "#2563eb"
  );
  const [customAccentSoft, setCustomAccentSoft] = React.useState<string>(
    initialSettings.customColors?.accentSoft || "#eff6ff"
  );
  const [customSidebarBg, setCustomSidebarBg] = React.useState<string>(
    initialSettings.customColors?.sidebarBg || "#ffffff"
  );
  const [customBg, setCustomBg] = React.useState<string>(
    initialSettings.customColors?.background || "#f8fafc"
  );

  const [customOpen, setCustomOpen] = React.useState(initialSettings.preset === "custom");

  const applyCustomColorsToDom = React.useCallback(
    (accent: string, soft: string, sidebar: string, bg: string) => {
      document.documentElement.setAttribute("data-ui-theme", "custom");
      document.body.setAttribute("data-ui-theme", "custom");

      const { vars, isDarkBg, isDarkSidebar } = computeThemeCssVariables({
        accent,
        accentSoft: soft,
        sidebarBg: sidebar,
        background: bg,
      });

      Object.entries(vars).forEach(([key, val]) => {
        document.documentElement.style.setProperty(key, val);
      });

      let styleTag = document.getElementById("custom-theme-vars") as HTMLStyleElement | null;
      if (!styleTag) {
        styleTag = document.createElement("style");
        styleTag.id = "custom-theme-vars";
        document.head.appendChild(styleTag);
      }
      const cssRules = Object.entries(vars)
        .map(([k, v]) => `${k}: ${v} !important;`)
        .join("\n");
      styleTag.innerHTML = `:root, [data-ui-theme="custom"], body { ${cssRules} }`;

      if (isDarkBg) {
        document.documentElement.setAttribute("data-mantine-color-scheme", "dark");
        document.documentElement.setAttribute("data-dark-bg", "true");
        document.body.setAttribute("data-dark-bg", "true");
      } else {
        document.documentElement.setAttribute("data-mantine-color-scheme", "light");
        document.documentElement.removeAttribute("data-dark-bg");
        document.body.removeAttribute("data-dark-bg");
      }

      if (isDarkSidebar) {
        document.documentElement.setAttribute("data-dark-sidebar", "true");
      } else {
        document.documentElement.removeAttribute("data-dark-sidebar");
      }
    },
    []
  );

  const clearCustomStylesFromDom = React.useCallback(() => {
    const styleTag = document.getElementById("custom-theme-vars");
    if (styleTag) styleTag.remove();
    const customProps = [
      "--accent",
      "--accent-soft",
      "--accent-foreground",
      "--ring",
      "--sidebar-bg",
      "--sidebar-fg",
      "--sidebar-muted",
      "--sidebar-muted-strong",
      "--sidebar-border",
      "--sidebar-hover",
      "--sidebar-card-bg",
      "--sidebar-card-border",
      "--background",
      "--foreground",
      "--card",
      "--surface-soft",
      "--background-alt",
      "--control-bg",
      "--border",
      "--border-strong",
      "--muted",
      "--muted-strong",
    ];
    customProps.forEach((prop) => {
      document.documentElement.style.removeProperty(prop);
    });
    document.documentElement.removeAttribute("data-dark-bg");
    document.body.removeAttribute("data-dark-bg");
    document.documentElement.removeAttribute("data-dark-sidebar");
  }, []);

  const handlePresetChange = (preset: ThemePreset) => {
    setCurrentPreset(preset);
    if (preset === "custom") {
      setCustomOpen(true);
      applyCustomColorsToDom(customAccent, customAccentSoft, customSidebarBg, customBg);
    } else {
      setCustomOpen(false);
      clearCustomStylesFromDom();
      document.documentElement.setAttribute("data-ui-theme", preset);
      document.body.setAttribute("data-ui-theme", preset);
      document.querySelectorAll("[data-ui-theme]").forEach((el) => {
        el.setAttribute("data-ui-theme", preset);
      });

      if (preset === "dark-executive") {
        document.documentElement.setAttribute("data-mantine-color-scheme", "dark");
        document.documentElement.setAttribute("data-dark-bg", "true");
        document.body.setAttribute("data-dark-bg", "true");
      } else {
        document.documentElement.setAttribute("data-mantine-color-scheme", "light");
      }
    }
  };

  const handleDensityChange = (density: ThemeDensity) => {
    setCurrentDensity(density);
    document.documentElement.setAttribute("data-ui-density", density);
    document.querySelectorAll("[data-ui-density]").forEach((el) => {
      el.setAttribute("data-ui-density", density);
    });
  };

  const handleCustomAccentChange = (color: string) => {
    setCustomAccent(color);
    const soft = `${color}20`;
    setCustomAccentSoft(soft);
    setCurrentPreset("custom");
    setCustomOpen(true);
    applyCustomColorsToDom(color, soft, customSidebarBg, customBg);
  };

  const handleCustomSidebarChange = (color: string) => {
    setCustomSidebarBg(color);
    setCurrentPreset("custom");
    setCustomOpen(true);
    applyCustomColorsToDom(customAccent, customAccentSoft, color, customBg);
  };

  const handleCustomBgChange = (color: string) => {
    setCustomBg(color);
    setCurrentPreset("custom");
    setCustomOpen(true);
    applyCustomColorsToDom(customAccent, customAccentSoft, customSidebarBg, color);
  };

  const handleApplyQuickPreset = (preset: (typeof QUICK_BRAND_PRESETS)[0]) => {
    setCustomAccent(preset.accent);
    setCustomAccentSoft(preset.accentSoft);
    setCustomSidebarBg(preset.sidebarBg);
    setCustomBg(preset.background);
    setCurrentPreset("custom");
    setCustomOpen(true);
    applyCustomColorsToDom(preset.accent, preset.accentSoft, preset.sidebarBg, preset.background);
  };

  const builtInPresets = THEME_PRESET_DEFINITIONS.filter((p) => p.key !== "custom");

  return (
    <form
      action={async (formData) => {
        await saveThemeSettingsAction(formData);
        setApplied(true);
        setTimeout(() => setApplied(false), 3000);
      }}
      className="space-y-5"
    >
      <input type="hidden" name="theme_preset" value={currentPreset} />
      <input type="hidden" name="theme_density" value={currentDensity} />
      <input type="hidden" name="custom_accent" value={customAccent} />
      <input type="hidden" name="custom_accent_soft" value={customAccentSoft} />
      <input type="hidden" name="custom_sidebar_bg" value={customSidebarBg} />
      <input type="hidden" name="custom_bg" value={customBg} />

      {/* Symmetric 4x3 Built-in Preset Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {builtInPresets.map((theme) => {
          const isChecked = currentPreset === theme.key;
          const themeLabel =
            isAr && THEME_AR[theme.key] ? THEME_AR[theme.key].label : theme.label;
          const themeDesc =
            isAr && THEME_AR[theme.key] ? THEME_AR[theme.key].desc : theme.description;

          return (
            <button
              key={theme.key}
              type="button"
              onClick={() => handlePresetChange(theme.key as ThemePreset)}
              className={`motion-press group flex flex-col gap-2 rounded-lg border p-3 text-left transition-colors ${
                isChecked
                  ? "border-[var(--accent)] bg-[var(--accent)]/[0.04]"
                  : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)]/70"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {theme.swatches?.map((color, idx) => (
                    <span
                      key={idx}
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                {isChecked ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[var(--border-strong)]" />
                )}
              </div>

              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-[var(--foreground)]">
                  {themeLabel}
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11.5px] text-[var(--muted)]">
                  {themeDesc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Collapsible Custom Palette Section */}
      <div
        className={`rounded-lg border transition-colors ${
          currentPreset === "custom"
            ? "border-[var(--accent)] bg-[var(--surface-soft)]"
            : "border-[var(--border)] bg-[var(--card)]"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (!customOpen) {
              handlePresetChange("custom");
            } else {
              setCustomOpen(false);
            }
          }}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted-strong)]">
              <Palette className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[var(--foreground)]">
                  {isAr ? "ألوان مخصصة" : "Couleurs personnalisées"}
                </span>
                <div className="flex items-center gap-1">
                  {[customAccent, customSidebarBg, customBg].map((c, idx) => (
                    <span
                      key={idx}
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <p className="text-[11.5px] text-[var(--muted)]">
                {isAr
                  ? "اضبط ألوان الهوية البصرية يدوياً."
                  : "Adaptez l'accent, le menu et le fond à votre logo."}
              </p>
            </div>
          </div>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform ${
              customOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {customOpen ? (
          <div className="space-y-4 border-t border-[var(--border)] p-4">
            {/* Quick Sector Palettes */}
            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-[var(--muted)]">
                {isAr ? "اقتراحات جاهزة" : "Palettes rapides"}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {QUICK_BRAND_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => handleApplyQuickPreset(p)}
                    className="motion-press flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 text-[11.5px] font-medium text-[var(--foreground)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)]"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: p.accent }}
                    />
                    <span className="truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3 Color Pickers */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-[var(--foreground)]">
                  {isAr ? "اللون الرئيسي" : "Couleur principale"}
                </label>
                <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] p-1.5">
                  <input
                    type="color"
                    value={customAccent}
                    onChange={(e) => handleCustomAccentChange(e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded border border-[var(--border)] bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={customAccent}
                    onChange={(e) => handleCustomAccentChange(e.target.value)}
                    className="w-full bg-transparent text-[12px] font-medium uppercase text-[var(--foreground)] tabular-nums focus:outline-none"
                    placeholder="#2563eb"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-[var(--foreground)]">
                  {isAr ? "القائمة الجانبية" : "Barre latérale"}
                </label>
                <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] p-1.5">
                  <input
                    type="color"
                    value={customSidebarBg}
                    onChange={(e) => handleCustomSidebarChange(e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded border border-[var(--border)] bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={customSidebarBg}
                    onChange={(e) => handleCustomSidebarChange(e.target.value)}
                    className="w-full bg-transparent text-[12px] font-medium uppercase text-[var(--foreground)] tabular-nums focus:outline-none"
                    placeholder="#ffffff"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-[var(--foreground)]">
                  {isAr ? "خلفية التطبيق" : "Fond de l'application"}
                </label>
                <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--card)] p-1.5">
                  <input
                    type="color"
                    value={customBg}
                    onChange={(e) => handleCustomBgChange(e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded border border-[var(--border)] bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={customBg}
                    onChange={(e) => handleCustomBgChange(e.target.value)}
                    className="w-full bg-transparent text-[12px] font-medium uppercase text-[var(--foreground)] tabular-nums focus:outline-none"
                    placeholder="#f8fafc"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Density Selector */}
      <div className="space-y-2 border-t border-[var(--border)] pt-4">
        <div className="text-[12px] font-medium text-[var(--foreground)]">
          {isAr ? "كثافة العرض" : "Densité d'affichage"}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:max-w-xl">
          {THEME_DENSITY_DEFINITIONS.map((density) => {
            const active = currentDensity === density.key;
            const meta = isAr ? DENSITY_AR[density.key] : DENSITY_FR[density.key];
            return (
              <button
                key={density.key}
                type="button"
                onClick={() => handleDensityChange(density.key as ThemeDensity)}
                className={`motion-press flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)]/[0.04]"
                    : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div>
                  <div className="text-[13px] font-medium text-[var(--foreground)]">
                    {meta?.label || density.label}
                  </div>
                  <div className="text-[11.5px] text-[var(--muted)]">
                    {meta?.desc || density.description}
                  </div>
                </div>
                {active ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[var(--border-strong)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit */}
      <div className="flex items-center gap-3 pt-1">
        <SubmitButton className="motion-press">{t.settings.applyTheme}</SubmitButton>
        {applied ? (
          <span className="text-[12px] font-medium text-emerald-700">
            {t.settings.themeSaved}
          </span>
        ) : null}
      </div>
    </form>
  );
}
