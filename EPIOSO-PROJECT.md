# Haloui ERP — EPIOSO Product & UI Foundation Brief

## 1. Identity Separation (`epioso-productize`)
- **Maintainer / Agency:** epioso studio
- **Product Identity:** Haloui ERP (internal working name until a final commercial product name is confirmed)
- **Tenant Data (Preserved):** `STE OURIDA STATION SARL`, `STE ANANAS TRANS`, branches, logos, contacts, receipts, and SQLite records remain untouched operational data.
- **Provenance:** Existing git history, upstream notices, and third-party libraries remain intact.

## 2. Locked Visual Craft Direction (`epioso-visual-ui-craft`)
- **Typography (`epiosodesign-typography-scout`):** `Switzer` variable (`--font-ui` & `--font-display`, Fontshare self-hosted offline in `app/fonts/`) + `IBM Plex Sans Arabic` (`--font-arabic`, Google Fonts OFL self-hosted offline in `app/fonts/`) + `Lora` (`--font-print-serif` for print documents). `font-variant-numeric: tabular-nums lining-nums` on every figure. Zero generic `Inter`/`Roboto`/`Arial` and zero dotted-zero monospace in UI.
- **Surface System (Mercury / Linear Ink):**
  - App canvas: `#F6F7F9`
  - Sidebar rail: `236px`, `#FAFBFD`, `1px solid #EAECEF` inner border
  - Cards & surfaces: `#FFFFFF`, `1px solid #EAECEF`, `12px` radius, micro-elevation (`0 1px 2px rgba(15, 23, 42, 0.04)`)
  - Primary Ink: `#0F172A` (active nav pill, primary CTA, featured KPI)
  - Focus / Accent highlight: `#2563EB` (Cobalt focus ring & subtle links)
  - Hairline dividers: `#EAECEF` (controls `#E5E7EB`)
- **Anti-Slop Rules:**
  - Zero `border-left: 3px solid ...` side-lines on KPIs, nav items, or panels.
  - Micro-badges only: `5.5px` haloed circular dot + `1px solid #EAECEF` `#FFFFFF` `6px`-radius chip. No bulky pastel pill-with-colored-border tags.
  - Borderless-outer data tables with inline Lucide SVG icons, right-aligned tabular amounts, and `28×28` Lucide `1.75px` row action buttons.
  - Zero emojis and zero raw Unicode arrows in UI/tables.
  - Solid opaque modals (`Dialog` via Radix, never translucent backgrounds).

## 3. Architecture Goal (Remove 3-Way UI Clash)
Currently the codebase mixes 3 styling layers:
1. `@mantine/*` (58 files)
2. Custom Tailwind + Radix (`components/ui/*` & `components/app-ui/*`)
3. Raw Tailwind ad-hoc modals (`fixed inset-0 bg-background`)

**Foundation Strategy:**
1. **Stage A (Now):** Lock tokens (`app/layout.tsx`, `app/globals.css`, `lib/mantine-theme.ts`), upgrade all core primitives (`Button`, `Input`, `Textarea`, `Badge`, `StatusPill`, `Card`, `Table`, `Dialog`, `SegmentedControl`, `RowActions`, `FilterBar`, `KpiTile`, `Panel`, `EmptyState`, `PageHeading`, `AppShell`, `SidebarNav`), and publish the interactive living library at **`/design-system`**.
2. **Stage B (Batch Rollout):** Migrate pages off Mantine/ad-hoc markup in batches of `4–6` screens per round using only the locked primitives:
   - Batch 1: `/dashboard`, `/devis`, `/factures`, `/bons-livraison`, `/bons-commande`, `/bons-sortie`
   - Batch 2: `/chiffre-affaires`, `/pos`, `/relances`, `/abonnements`, `/declaration-tva`, `/rapprochement-bancaire`
   - Batch 3: `/transferts`, `/inventaires`, `/lots-series`, `/reapprovisionnement`, `/emplacements`, `/nomenclatures`, `/etiquettes`
   - Batch 4: `/produits`, `/clients`, `/opportunites`, `/grilles-tarifaires`, `/commissions`, `/devises`, `/marge-rentabilite`
   - Batch 5: `/personnel`, `/pointeuse`, `/conges`, `/paie`, `/notes-frais`, `/messagerie`, `/parametres`, `/utilisateurs`, `/login`

## 4. Reviewed vs Unreviewed
- **Stage A Foundation (`Switzer` + `IBM Plex Sans Arabic`, `@layer mantine`, `/design-system`, pure-Radix `AppDateInput` + `Dialog`):** Done & browser-verified (`1440×900`, `0` console/network errors).
- **Batch 1 (`/dashboard`, `/devis`, `/factures`, `/bons-livraison`, `/bons-commande`, `/bons-sortie`):** Done & browser-verified.
- **Batch 2 (`/chiffre-affaires`, `/relances`, `/abonnements`, `/declaration-tva`, `/rapprochement-bancaire`):** Done & browser-verified.
- **Batch 3 (`/transferts`, `/inventaires`, `/lots-series`, `/reapprovisionnement`, `/emplacements`, `/nomenclatures`, `/etiquettes`):** Done & browser-verified.
- **Batch 4 (`/produits`, `/clients`, `/opportunites`, `/grilles-tarifaires`, `/commissions`, `/devises`, `/marge-rentabilite`):** Done in code (`tsc` clean); browser audit deferred due to `flash` 429 quota limit.
- **Batch 5 (`/personnel`, `/pointeuse`, `/conges`, `/paie`, `/notes-frais`, `/messagerie`, `/parametres`, `/login`):** Done in code (`tsc` clean); browser audit pending.
- **Functional E2E QA (Waves 1–5):** Completed on commit `b17fd2c` (`main`).
