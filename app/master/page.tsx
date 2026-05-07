import { MasterAdminTable } from "@/components/master/master-admin-table";
import { MasterCreateAdminForm } from "@/components/master/master-create-admin-form";
import { requireRole } from "@/lib/auth/dal";
import { listRestaurantAdmins } from "@/lib/master/service";

export default async function MasterPage() {
  const viewer = await requireRole("MASTER");
  const adminRows = await listRestaurantAdmins();
  const activeAdmins = adminRows.filter((row) => row.adminStatus === "ACTIVE").length;
  const inactiveAdmins = adminRows.length - activeAdmins;
  const activeRestaurants = adminRows.filter(
    (row) => row.restaurantStatus === "ACTIVE",
  ).length;

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-[1.75rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Perfil autenticado
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-stone-950">
              {viewer.fullName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
              Esta área agora centraliza o cadastro operacional dos restaurantes
              e dos respectivos donos/admins, com ações de edição, senha,
              ativação e exclusão definitiva.
            </p>
          </div>

          <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Papel: <strong>{viewer.role}</strong>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="glass-card rounded-[1.5rem] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Admins ativos
          </p>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {activeAdmins}
          </div>
        </article>
        <article className="glass-card rounded-[1.5rem] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Admins inativos
          </p>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {inactiveAdmins}
          </div>
        </article>
        <article className="glass-card rounded-[1.5rem] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Restaurantes ativos
          </p>
          <div className="mt-3 text-3xl font-semibold text-stone-950">
            {activeRestaurants}
          </div>
        </article>
      </section>

      <MasterCreateAdminForm />
      <MasterAdminTable rows={adminRows} />
    </div>
  );
}

