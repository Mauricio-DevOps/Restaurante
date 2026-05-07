import Link from "next/link";

import { RestaurantMenuEditor } from "@/components/restaurant/restaurant-menu-editor";
import { requireRole } from "@/lib/auth/dal";
import { getRestaurantMenuEditorView } from "@/lib/restaurant/service";

export default async function RestauranteCardapioPage() {
  const viewer = await requireRole("ADMIN_RESTAURANTE");

  if (!viewer.restaurantId || !viewer.restaurant) {
    throw new Error("Usuário administrador sem restaurante vinculado.");
  }

  const view = await getRestaurantMenuEditorView(viewer.restaurantId);

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-[1.75rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Editor do cardápio
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-stone-950">
              {view.restaurantName}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-600">
              Edite a capa, a paleta de cores, as categorias e os itens com
              prévia ao vivo. Ao salvar, o cardápio público é publicado na hora.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/restaurante"
              className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Voltar ao resumo
            </Link>
            <Link
              href={`/cardapio/${view.restaurantId}`}
              className="rounded-2xl bg-stone-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
              target="_blank"
              rel="noreferrer"
            >
              Ver cardápio público
            </Link>
          </div>
        </div>
      </section>

      <RestaurantMenuEditor initialView={view} />
    </div>
  );
}

