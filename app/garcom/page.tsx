import { cookies } from "next/headers";

import { selectCurrentRestaurantWaiterAction } from "@/app/garcom/actions";
import { WaiterQueuePanel } from "@/components/restaurant/waiter-queue-panel";
import { requireRole } from "@/lib/auth/dal";
import { getWaiterDashboardView } from "@/lib/restaurant/service";
import { getRestaurantWaiterCookieName } from "@/lib/restaurant/waiter-session";

export default async function GarcomPage() {
  const viewer = await requireRole("GARCOM");

  if (!viewer.restaurantId || !viewer.restaurant) {
    throw new Error("Garcom sem restaurante vinculado.");
  }

  const cookieStore = await cookies();
  const selectedWaiterId =
    cookieStore.get(getRestaurantWaiterCookieName(viewer.restaurantId))?.value ?? null;
  const view = await getWaiterDashboardView(viewer.restaurantId, selectedWaiterId);

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-[1.75rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Operacao vinculada
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-stone-950">
              {viewer.restaurant.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
              Escolha qual garcom voce representa para destacar suas mesas e registrar
              quem iniciou ou resolveu cada atendimento.
            </p>
          </div>

          <div className="rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
            Perfil: <strong>{viewer.role}</strong>
          </div>
        </div>
      </section>

      {view.waiters.length === 0 ? (
        <section className="glass-card rounded-[1.75rem] p-6 text-sm leading-6 text-stone-600">
          Este restaurante ainda nao possui garcons cadastrados. Volte ao painel do
          restaurante e cadastre a equipe primeiro.
        </section>
      ) : (
        <section className="glass-card rounded-[1.75rem] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                Identificacao
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                Qual garcom voce e?
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                A selecao fica salva nesta sessao e define quem esta atendendo os eventos.
              </p>
            </div>

            {view.selectedWaiterName ? (
              <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                Garcom atual: <strong>{view.selectedWaiterName}</strong>
              </div>
            ) : null}
          </div>

          <form action={selectCurrentRestaurantWaiterAction} className="mt-6 flex flex-wrap gap-3">
            <select
              name="waiterId"
              defaultValue={view.selectedWaiterId ?? ""}
              className="min-w-[260px] rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
            >
              <option value="" disabled>
                Selecione um garcom
              </option>
              {view.waiters.map((waiter) => (
                <option key={waiter.id} value={waiter.id}>
                  {waiter.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)]"
            >
              Confirmar garcom
            </button>
          </form>
        </section>
      )}

      {view.waiters.length > 0 && view.selectedWaiterId ? (
        <WaiterQueuePanel initialView={view} />
      ) : null}
    </div>
  );
}
