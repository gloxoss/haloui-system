"use client";

import Link from "next/link";
import { startTransition, useDeferredValue, useEffect, useState } from "react";
import { Modal, Stack, Text, TextInput } from "@mantine/core";
import { Search } from "lucide-react";

import { useTranslation } from "@/lib/i18n";
import type { SearchResult } from "@/lib/types";

export function CommandPalette() {
  const { t, locale } = useTranslation();
  const isAr = locale === "ar";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        startTransition(() => setOpen((current) => !current));
      }

      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || !deferredQuery.trim()) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(deferredQuery)}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const payload = (await response.json()) as { results: SearchResult[] };
        startTransition(() => setResults(payload.results));
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }, 150);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [deferredQuery, open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.commandPalette.triggerButton}
        className="inline-flex h-8.5 items-center gap-2 rounded-[7px] border border-[var(--border-strong)] bg-[var(--card)] px-2.5 text-[12px] font-medium text-[var(--muted-strong)] shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-colors duration-150 hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)] active:scale-[0.98]"
      >
        <Search size={14} strokeWidth={1.6} className="shrink-0 text-[var(--muted)]" />
        <span className="hidden md:inline">{isAr ? "بحث" : "Rechercher"}</span>
        <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface-soft)] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--muted)] md:inline">
          Ctrl K
        </kbd>
      </button>

      <Modal
        opened={open}
        onClose={() => setOpen(false)}
        title={t.commandPalette.modalTitle}
        centered
        radius="md"
        size="lg"
      >
        <Stack gap="md">
          <TextInput
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={t.commandPalette.placeholder}
            leftSection={<Search size={15} strokeWidth={1.6} />}
            radius="md"
            dir={isAr ? "rtl" : "ltr"}
          />

          <div className="flex flex-col gap-1.5">
            {results.length === 0 ? (
              <Text c="dimmed" size="sm" ta={isAr ? "right" : "left"}>
                {query.trim() ? t.commandPalette.noResults : t.commandPalette.startTyping}
              </Text>
            ) : (
              results.map((result) => (
                <Link
                  key={`${result.type}-${result.id}`}
                  href={result.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-2.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--card)]"
                  style={{ textAlign: isAr ? "right" : "left" }}
                >
                  <div className="text-sm font-medium text-[var(--foreground)]">{result.label}</div>
                  <div className="text-xs text-[var(--muted)]">{result.meta}</div>
                </Link>
              ))
            )}
          </div>
        </Stack>
      </Modal>
    </>
  );
}
