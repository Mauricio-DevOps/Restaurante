import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { getDashboardPathForRole } from "@/lib/auth/routing";
import { getOptionalProfile } from "@/lib/auth/dal";

type LoginPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const viewer = await getOptionalProfile();

  if (viewer) {
    redirect(getDashboardPathForRole(viewer.role));
  }

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const nextPath =
    typeof resolvedSearchParams.next === "string"
      ? resolvedSearchParams.next
      : undefined;

  return (
    <section className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-center">
      <div className="space-y-5">
        <span className="inline-flex rounded-full border border-[var(--border)] bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--brand-deep)]">
          Acesso interno
        </span>

        <div className="max-w-2xl space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight text-stone-950 sm:text-5xl">
            Login com redirecionamento automático por perfil.
          </h1>
          <p className="text-base leading-7 text-stone-700 sm:text-lg">
            O cliente não faz login. Esta área atende apenas o time interno:
            master, administrador do restaurante e garçom.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            "MASTER gerencia restaurantes e usuários",
            "ADMIN_RESTAURANTE prepara operação e cardápio",
            "GARCOM acompanha eventos e atendimento",
          ].map((item) => (
            <div
              key={item}
              className="glass-card rounded-3xl px-4 py-4 text-sm leading-6 text-stone-700"
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <LoginForm nextPath={nextPath} />
    </section>
  );
}

