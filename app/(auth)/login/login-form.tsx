"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, Eye, EyeOff, Lock, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);

        startTransition(async () => {
          setError("");
          const result = await signIn("credentials", {
            username: String(formData.get("username") || ""),
            password: String(formData.get("password") || ""),
            redirect: false,
          });

          if (result?.error) {
            setError("Identifiants invalides ou utilisateur désactivé.");
            return;
          }

          router.push("/dashboard");
          router.refresh();
        });
      }}
    >
      <Field label="Nom d'utilisateur">
        <div className="relative">
          <User
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]"
            strokeWidth={1.75}
          />
          <Input
            name="username"
            defaultValue="admin"
            autoComplete="username"
            required
            className="pl-8"
          />
        </div>
      </Field>

      <Field label="Mot de passe">
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]"
            strokeWidth={1.75}
          />
          <Input
            name="password"
            type={showPassword ? "text" : "password"}
            defaultValue="admin123"
            autoComplete="current-password"
            required
            className="pl-8 pr-9"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[var(--muted)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
          >
            {showPassword ? (
              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </Field>

      {error ? (
        <div className="flex items-center gap-2 rounded-[7px] border border-rose-200 bg-[var(--danger-soft)] px-3 py-2 text-[12px] font-medium text-[var(--danger)]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </div>
      ) : null}

      <p className="text-[11.5px] text-[var(--muted)]">
        Mot de passe oublié ? Contactez l&apos;administrateur.
      </p>

      <Button type="submit" size="lg" disabled={pending} className="mt-1 w-full">
        {pending ? "Connexion..." : "Se connecter"}
      </Button>
    </form>
  );
}
