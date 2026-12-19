import { createTheme, rem } from "@mantine/core";

export const mantineTheme = createTheme({
  fontFamily: "var(--font-ui), Switzer, system-ui, sans-serif",
  fontFamilyMonospace: "var(--font-ui), Switzer, system-ui, sans-serif",
  headings: {
    fontFamily: "var(--font-ui), Switzer, system-ui, sans-serif",
    fontWeight: "600",
  },
  primaryColor: "brand",
  primaryShade: 8,
  colors: {
    brand: [
      "#f8fafc",
      "#f1f5f9",
      "#e2e8f0",
      "#cbd5e1",
      "#94a3b8",
      "#64748b",
      "#475569",
      "#334155",
      "#0f172a",
      "#020617",
    ],
  },
  defaultRadius: "sm",
  radius: {
    xs: rem(6),
    sm: rem(8),
    md: rem(10),
    lg: rem(12),
    xl: rem(16),
  },
  spacing: {
    xs: rem(8),
    sm: rem(12),
    md: rem(16),
    lg: rem(20),
    xl: rem(24),
  },
  shadows: {
    xs: "0 1px 2px rgba(15, 23, 42, 0.04)",
    sm: "0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)",
    md: "0 4px 12px rgba(15, 23, 42, 0.07)",
    lg: "0 12px 32px rgba(15, 23, 42, 0.12)",
  },
  other: {
    appBackground: "var(--background)",
    appCard: "var(--card)",
    appBorder: "var(--border)",
    appMuted: "var(--muted)",
  },
});
