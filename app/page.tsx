import Link from "next/link";

import { DEFAULT_DEMO_RESTAURANT_ID } from "@/lib/auth/constants";

const features = [
  "Login funcional com redirecionamento por perfil",
  "Áreas privadas separadas para master, admin e garçom",
  "Rota pública preparada para cardápio por QR Code",
  "Supabase SSR com sessão por cookie e DAL de autorização",
];

export default function HomePage() {
  return (
    <section className="hero-grid relative overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface-strong)] px-6 py-10 shadow-[0_24px_80px_rgba(41,24,17,0.12)] sm:px-8 lg:px-12">
      <div className="absolute -right-10 top-8 h-44 w-44 rounded-full bg-[var(--brand-muted)] blur-3xl" />
      <div className="absolute bottom-0 left-0 h-40 w-40 rounded-full bg-orange-200/70 blur-3xl" />

      <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_360px]">
        <div className="space-y-6">
          <span className="inline-flex rounded-full border border-[var(--border)] bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--brand-deep)]">
            Etapa 1 implementada
          </span>

          <div className="max-w-3xl space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight text-stone-950 sm:text-5xl">
              Base pronta para autenticação, perfis e áreas protegidas.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-stone-700 sm:text-lg">
              O projeto já sobe com estrutura de login interno, redirecionamento
              por papel, DAL de autorização em servidor, seed local do Supabase
              e rota pública reservada para o cardápio do cliente.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature}
                className="glass-card rounded-3xl px-5 py-4 text-sm text-stone-700"
              >
                {feature}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-full bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)]"
            >
              Acessar login interno
            </Link>
            <Link
              href={`/cardapio/${DEFAULT_DEMO_RESTAURANT_ID}`}
              className="rounded-full border border-[var(--border)] bg-white/80 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Abrir cardápio público demo
            </Link>
          </div>
        </div>

        <aside className="glass-card rounded-[1.75rem] p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-stone-950">
              Setup local
            </h2>
            <p className="mt-1 text-sm leading-6 text-stone-600">
              O projeto já inclui migration, seed local do Supabase e bootstrap
              remoto por service role.
            </p>
          </div>

          <div className="space-y-3">
            {[
              "1. Copie .env.example para .env.local",
              "2. Rode npm run supabase:start para subir auth e banco",
              "3. Rode npm run dev para abrir a aplicação",
              "4. Use o bootstrap remoto se quiser apontar para um projeto hospedado",
            ].map((step) => (
              <div
                key={step}
                className="rounded-2xl border border-[var(--border)] bg-white/80 px-4 py-3 text-sm leading-6 text-stone-700"
              >
                {step}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
