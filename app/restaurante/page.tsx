import Link from "next/link";

import { RestaurantMenuPreview } from "@/components/restaurant/menu-preview";
import { requireRole } from "@/lib/auth/dal";
import {
  getRestaurantMenuEditorView,
  getRestaurantOperationsView,
} from "@/lib/restaurant/service";
import { formatPriceInCents } from "@/lib/restaurant/utils";

export default async function RestaurantePage() {
  const viewer = await requireRole("ADMIN_RESTAURANTE");

  if (!viewer.restaurantId || !viewer.restaurant) {
    throw new Error("Administrador sem restaurante vinculado.");
  }

  const view = await getRestaurantMenuEditorView(viewer.restaurantId);
  const operationsView = await getRestaurantOperationsView(viewer.restaurantId);
  const activeCategories = view.categories.filter(
    (category) =>
      category.status === "ACTIVE" &&
      category.items.some((item) => item.status === "ACTIVE"),
  );
  const activeItems = view.categories.flatMap((category) =>
    category.items.filter((item) => item.status === "ACTIVE"),
  );
  const highlightItem = activeItems[0] ?? null;

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-[1.75rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Resumo do cardapio
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-stone-950">
              {view.restaurantName}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-600">
              {view.publicDescription ||
                "Edite a capa, a paleta de cores, as categorias e os itens em uma tela dedicada. O que voce salvar aqui aparece na hora no cardapio publico do restaurante."}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/restaurante/operacao"
              className="rounded-2xl border border-[var(--border)] bg-white/90 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Editar restaurante
            </Link>
            <Link
              href="/restaurante/cardapio"
              className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)]"
            >
              Editar cardapio
            </Link>
            <Link
              href={`/cardapio/${view.restaurantId}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl border border-[var(--border)] bg-white/90 px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Ver cardapio publico
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="glass-card rounded-[1.5rem] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Categorias ativas
          </div>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {activeCategories.length}
          </div>
        </article>

        <article className="glass-card rounded-[1.5rem] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Itens ativos
          </div>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {activeItems.length}
          </div>
        </article>

        <article className="glass-card rounded-[1.5rem] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Cor primaria
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span
              className="h-11 w-11 rounded-2xl border border-white/60 shadow-inner"
              style={{ backgroundColor: view.primaryColor }}
            />
            <div className="text-sm font-semibold text-stone-800">
              {view.primaryColor}
            </div>
          </div>
        </article>

        <article className="glass-card rounded-[1.5rem] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Cor secundaria
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span
              className="h-11 w-11 rounded-2xl border border-white/60 shadow-inner"
              style={{ backgroundColor: view.secondaryColor }}
            />
            <div className="text-sm font-semibold text-stone-800">
              {view.secondaryColor}
            </div>
          </div>
        </article>

        <article className="glass-card rounded-[1.5rem] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Garcons cadastrados
          </div>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {operationsView.waiters.length}
          </div>
        </article>

        <article className="glass-card rounded-[1.5rem] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Mesas cadastradas
          </div>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {operationsView.tables.length}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_360px]">
        <RestaurantMenuPreview
          restaurantName={view.restaurantName}
          restaurantDescription={view.publicDescription}
          coverImageUrl={view.coverImageUrl}
          primaryColor={view.primaryColor}
          secondaryColor={view.secondaryColor}
          categories={view.categories.map((category) => ({
            id: category.id,
            name: category.name,
            status: category.status,
            items: category.items.map((item) => ({
              id: item.id,
              name: item.name,
              description: item.description,
              priceLabel: formatPriceInCents(item.priceCents),
              imageUrl: item.imageUrl,
              status: item.status,
            })),
          }))}
          compact
          emptyMessage="Nenhum item ativo foi publicado ainda. Clique em editar para montar o cardapio."
        />

        <div className="space-y-6">
          <section className="glass-card rounded-[1.5rem] p-5">
            <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Capa atual
            </div>
            <div className="mt-4 overflow-hidden rounded-[1.35rem] border border-[var(--border)] bg-stone-100">
              {view.coverImageUrl ? (
                <img
                  src={view.coverImageUrl}
                  alt={`Capa de ${view.restaurantName}`}
                  className="h-56 w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-56 items-center justify-center px-6 text-center text-sm font-medium text-white"
                  style={{
                    background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
                  }}
                >
                  Sua capa ainda nao foi enviada. Edite o cardapio para publicar
                  uma imagem de destaque.
                </div>
              )}
            </div>
          </section>

          <section className="glass-card rounded-[1.5rem] p-5">
            <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Destaque rapido
            </div>
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4">
                <div className="text-sm font-semibold text-stone-900">
                  {highlightItem?.name ?? "Nenhum item publicado"}
                </div>
                <div className="mt-2 text-sm leading-6 text-stone-600">
                  {highlightItem?.description ??
                    "Assim que voce publicar itens ativos, um destaque do cardapio aparece aqui."}
                </div>
                {highlightItem ? (
                  <div className="mt-3 text-sm font-semibold text-stone-950">
                    {formatPriceInCents(highlightItem.priceCents)}
                  </div>
                ) : null}
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm leading-6 text-stone-600">
                Restaurante publico em <strong>/cardapio/{view.restaurantId}</strong>
              </div>
            </div>
          </section>

          <section className="glass-card rounded-[1.5rem] p-5">
            <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Operacao do salao
            </div>
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm leading-6 text-stone-600">
                Login do garcom:{" "}
                <strong>
                  {operationsView.waiterLogin.email ?? "Nao configurado"}
                </strong>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm leading-6 text-stone-600">
                Configure mesas, garcons e o login operacional em{" "}
                <strong>/restaurante/operacao</strong>.
              </div>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
