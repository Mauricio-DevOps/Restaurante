import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Restaurantes",
  description: "Base operacional do sistema de restaurantes com autenticação por perfil.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="app-shell">
          <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
            <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--surface-strong)] px-5 py-3 shadow-sm">
              <Link href="/" className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-semibold uppercase tracking-[0.25em] text-white">
                  RS
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                    Restaurantes
                  </span>
                  <span className="text-sm text-stone-600">
                    MVP operacional para cardápio, perfis e comandas
                  </span>
                </span>
              </Link>

              <nav className="flex items-center gap-2 text-sm">
                <Link
                  href="/"
                  className="rounded-full border border-transparent px-4 py-2 text-stone-700 transition hover:border-[var(--border)] hover:bg-white/70"
                >
                  Início
                </Link>
                <Link
                  href="/login"
                  className="rounded-full bg-[var(--brand)] px-4 py-2 font-medium text-white transition hover:bg-[var(--brand-deep)]"
                >
                  Entrar
                </Link>
              </nav>
            </header>

            <main className="flex-1">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}

