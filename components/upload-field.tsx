"use client";

import Image from "next/image";
import { startTransition, useRef, useState } from "react";
import { Upload } from "lucide-react";

import { Button } from "@/components/ui/button";

export function UploadField({
  name,
  folder,
  initialValue,
  label,
}: {
  name: string;
  folder: "logos" | "employees" | "caisse";
  initialValue?: string;
  label: string;
}) {
  const [value, setValue] = useState(initialValue ?? "");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      <div className="text-[12px] font-medium text-[var(--foreground)]">{label}</div>
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border)] bg-[var(--card)]">
          {value ? (
            <Image
              src={value}
              alt={label}
              width={56}
              height={56}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <span className="px-2 text-center text-[10.5px] text-[var(--muted)]">
              Aucun
            </span>
          )}
        </div>

        <input type="hidden" name={name} value={value} readOnly />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;

            startTransition(async () => {
              setBusy(true);
              const payload = new FormData();
              payload.append("folder", folder);
              payload.append("file", file);

              const response = await fetch("/api/upload", {
                method: "POST",
                body: payload,
              });

              const result = (await response.json()) as { path?: string };
              if (result.path) {
                setValue(result.path);
              }
              setBusy(false);
              if (fileRef.current) fileRef.current.value = "";
            });
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="motion-press h-8 px-3 text-[12px]"
          >
            <Upload className="h-3.5 w-3.5" />
            {busy ? "Envoi..." : value ? "Remplacer" : "Choisir une image"}
          </Button>

          {value ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setValue("")}
              className="h-8 rounded-md px-2.5 text-[12px] font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
            >
              Retirer
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
