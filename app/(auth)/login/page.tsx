import Image from "next/image";
import { redirect } from "next/navigation";

import { getAuthSession } from "@/lib/auth";
import { getActiveCompany } from "@/lib/company";

import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getAuthSession();
  if (session?.user) {
    redirect("/dashboard");
  }

  const company = await getActiveCompany();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="haloui-card p-7">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-soft)]">
              <Image
                src={company.logo_path || "/assets/brand-icon.svg"}
                alt={company.name}
                width={40}
                height={40}
                className="h-9 w-9 object-contain"
              />
            </div>

            <h1 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-[var(--foreground)]">
              {company.name}
            </h1>
            <p className="mt-1 text-[12.5px] text-[var(--muted)]">
              Connexion à l&apos;espace de gestion
            </p>
            {company.arabic_name ? (
              <p
                dir="rtl"
                className="mt-0.5 text-[12.5px] text-[var(--muted)]"
                style={{ fontFamily: "var(--font-arabic), sans-serif" }}
              >
                {company.arabic_name}
              </p>
            ) : null}
          </div>

          <div className="mt-6">
            <LoginForm />
          </div>
        </div>

        <p className="mt-4 text-center text-[11.5px] text-[var(--muted)]">
          Système de gestion commerciale · epioso studio
        </p>
      </div>
    </main>
  );
}
