"use client";

import { useActionState, useEffect, useState } from "react";

import {
  changeRestaurantAdminPasswordAction,
  deleteRestaurantAdminAction,
  toggleRestaurantAdminStatusAction,
  updateRestaurantAdminAction,
} from "@/app/master/actions";
import { MasterDialog } from "@/components/master/master-dialog";
import { formatMasterDate } from "@/lib/master/utils";
import {
  initialMasterActionState,
  type MasterActionState,
  type MasterAdminRow,
} from "@/lib/master/types";

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status: "ACTIVE" | "INACTIVE";
}) {
  const className =
    status === "ACTIVE"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : "border-stone-200 bg-stone-100 text-stone-700";

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${className}`}
    >
      {label}: {status === "ACTIVE" ? "Ativo" : "Inativo"}
    </span>
  );
}

function FieldError({
  state,
  name,
}: {
  state: MasterActionState;
  name: string;
}) {
  const message = state.fieldErrors?.[name]?.[0];

  if (!message) {
    return null;
  }

  return <p className="text-sm text-red-700">{message}</p>;
}

function InlineFeedback({ state }: { state: MasterActionState }) {
  if (!state.message || state.status === "idle") {
    return null;
  }

  return (
    <div
      className={`rounded-2xl px-3 py-2 text-xs leading-5 ${
        state.status === "success"
          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {state.message}
    </div>
  );
}

function RowActions({ row }: { row: MasterAdminRow }) {
  const [dialog, setDialog] = useState<"edit" | "password" | "delete" | null>(null);
  const [editState, editAction, editPending] = useActionState(
    updateRestaurantAdminAction,
    initialMasterActionState,
  );
  const [passwordState, passwordAction, passwordPending] = useActionState(
    changeRestaurantAdminPasswordAction,
    initialMasterActionState,
  );
  const [toggleState, toggleAction, togglePending] = useActionState(
    toggleRestaurantAdminStatusAction,
    initialMasterActionState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteRestaurantAdminAction,
    initialMasterActionState,
  );

  useEffect(() => {
    if (editState.status === "success") {
      setDialog(null);
    }
  }, [editState.status]);

  useEffect(() => {
    if (passwordState.status === "success") {
      setDialog(null);
    }
  }, [passwordState.status]);

  useEffect(() => {
    if (deleteState.status === "success") {
      setDialog(null);
    }
  }, [deleteState.status]);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDialog("edit")}
          className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
        >
          Editar
        </button>
        <button
          type="button"
          onClick={() => setDialog("password")}
          className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
        >
          Alterar senha
        </button>
        <form action={toggleAction}>
          <input type="hidden" name="userId" value={row.userId} />
          <button
            type="submit"
            disabled={togglePending}
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {togglePending
              ? "Salvando..."
              : row.adminStatus === "ACTIVE"
                ? "Inativar"
                : "Reativar"}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setDialog("delete")}
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 transition hover:bg-red-100"
        >
          Excluir definitivamente
        </button>
      </div>

      <div className="mt-3 space-y-2">
        <InlineFeedback state={toggleState} />
        <InlineFeedback state={deleteState} />
      </div>

      <MasterDialog
        open={dialog === "edit"}
        title="Editar administrador"
        description="Atualize o nome do restaurante, o nome do administrador e o email de login."
        onClose={() => setDialog(null)}
      >
        <form action={editAction} className="space-y-4">
          <input type="hidden" name="userId" value={row.userId} />
          <input type="hidden" name="restaurantId" value={row.restaurantId} />

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">
              Nome do restaurante
            </span>
            <input
              name="restaurantName"
              type="text"
              defaultValue={row.restaurantName}
              className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
            />
            <FieldError state={editState} name="restaurantName" />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">
              Nome do administrador
            </span>
            <input
              name="adminName"
              type="text"
              defaultValue={row.adminName}
              className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
            />
            <FieldError state={editState} name="adminName" />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Email</span>
            <input
              name="email"
              type="email"
              defaultValue={row.email}
              className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
            />
            <FieldError state={editState} name="email" />
          </label>

          <InlineFeedback state={editState} />

          <button
            type="submit"
            disabled={editPending}
            className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {editPending ? "Salvando..." : "Salvar alterações"}
          </button>
        </form>
      </MasterDialog>

      <MasterDialog
        open={dialog === "password"}
        title="Alterar senha"
        description="A troca de senha é separada da edição dos demais dados do cadastro."
        onClose={() => setDialog(null)}
      >
        <form action={passwordAction} className="space-y-4">
          <input type="hidden" name="userId" value={row.userId} />

          <label className="block space-y-2">
            <span className="text-sm font-medium text-stone-800">Nova senha</span>
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo de 8 caracteres"
              className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
            />
            <FieldError state={passwordState} name="password" />
          </label>

          <InlineFeedback state={passwordState} />

          <button
            type="submit"
            disabled={passwordPending}
            className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {passwordPending ? "Salvando..." : "Atualizar senha"}
          </button>
        </form>
      </MasterDialog>

      <MasterDialog
        open={dialog === "delete"}
        title="Excluir administrador"
        description="Essa ação remove o usuário do auth, apaga o perfil por cascade e inativa o restaurante vinculado."
        onClose={() => setDialog(null)}
      >
        <form action={deleteAction} className="space-y-4">
          <input type="hidden" name="userId" value={row.userId} />

          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm leading-6 text-red-900">
            <p>
              <strong>Restaurante:</strong> {row.restaurantName}
            </p>
            <p>
              <strong>Administrador:</strong> {row.adminName}
            </p>
            <p>
              <strong>Email:</strong> {row.email}
            </p>
          </div>

          <InlineFeedback state={deleteState} />

          <button
            type="submit"
            disabled={deletePending}
            className="rounded-2xl bg-red-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {deletePending ? "Excluindo..." : "Confirmar exclusão definitiva"}
          </button>
        </form>
      </MasterDialog>
    </>
  );
}

export function MasterAdminTable({ rows }: { rows: MasterAdminRow[] }) {
  if (rows.length === 0) {
    return (
      <section className="glass-card rounded-[1.75rem] p-6">
        <h2 className="text-2xl font-semibold text-stone-950">
          Admins cadastrados
        </h2>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          Nenhum administrador de restaurante foi cadastrado ainda. Use o
          formulário acima para criar o primeiro acesso.
        </p>
      </section>
    );
  }

  return (
    <section className="glass-card rounded-[1.75rem] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Admins cadastrados
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-stone-950">
            Gestão operacional dos restaurantes
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
            Edite dados, troque senhas, inative acessos ou exclua
            definitivamente o administrador e o restaurante vinculado.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-white/80 px-4 py-3 text-sm text-stone-700">
          Total de admins: <strong>{rows.length}</strong>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {rows.map((row) => (
          <article
            key={row.userId}
            className="rounded-[1.5rem] border border-[var(--border)] bg-white/70 p-5"
          >
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.95fr)_minmax(0,0.95fr)]">
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Restaurante
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-stone-950">
                    {row.restaurantName}
                  </h3>
                  <p className="mt-2 text-sm text-stone-600">
                    Slug: <span className="font-medium">{row.restaurantSlug}</span>
                  </p>
                </div>
                <StatusBadge label="Restaurante" status={row.restaurantStatus} />
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Administrador
                </div>
                <div>
                  <div className="text-lg font-semibold text-stone-950">
                    {row.adminName}
                  </div>
                  <div className="mt-2 text-sm text-stone-600">{row.email}</div>
                </div>
                <StatusBadge label="Admin" status={row.adminStatus} />
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Controle
                </div>
                <p className="text-sm text-stone-600">
                  Criado em {formatMasterDate(row.createdAt)}
                </p>
                <RowActions row={row} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

