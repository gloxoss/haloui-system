"use client";

import * as React from "react";

export function AnimatedValue({
  value,
  duration = 550,
}: {
  value: string;
  duration?: number;
}) {
  // Parse leading/trailing number segment while preserving currency/formatting
  const match = value.match(/^([^\d-]*)(-?[\d\s.,]+)(.*)$/);
  const numericTarget = match
    ? Number(match[2].replace(/\s/g, "").replace(",", "."))
    : NaN;
  const isAnimatable = Boolean(match && Number.isFinite(numericTarget) && numericTarget !== 0);

  const [display, setDisplay] = React.useState(value);

  React.useEffect(() => {
    if (!isAnimatable || !match) {
      setDisplay(value);
      return;
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(value);
      return;
    }

    const [, prefix, rawNumber, suffix] = match;
    const hasDecimals = rawNumber.includes(",") || rawNumber.includes(".");
    const decimals = hasDecimals ? (rawNumber.split(/[,.]/)[1]?.length ?? 2) : 0;
    const decimalSep = rawNumber.includes(",") ? "," : ".";
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      // ease-out-cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = numericTarget * eased;
      const fixed = current.toFixed(decimals);
      const [intPart, decPart] = fixed.split(".");
      const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
      const formatted = decPart ? `${formattedInt}${decimalSep}${decPart}` : formattedInt;
      setDisplay(`${prefix}${formatted}${suffix}`);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration, isAnimatable]);

  return <>{display}</>;
}
