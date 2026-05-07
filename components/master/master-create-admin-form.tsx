"use client";

import { useActionState, useEffect, useRef } from "react";

import { createRestaurantAdminAction } from "@/app/master/actions";
import {
  initialMasterActionState,
  type MasterActionState,
} from "@/lib/master/types";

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

export function MasterCreateAdminForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    createRestaurantAdminAction,
    initialMasterActionState,
  );

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state.status]);

  return (
    <section className="glass-card rounded-[1.75rem] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Novo restaurante + admin
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-stone-950">
            Cadastrar dono do restaurante
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
            O fluxo cria o restaurante, gera o slug automaticamente e já vincula
            um usuário interno com perfil fixo de administrador do restaurante.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          Perfil fixo: <strong>ADMIN_RESTAURANTE</strong>
        </div>
      </div>

      <form ref={formRef} action={formAction} className="mt-6 grid gap-4 lg:grid-cols-2">
        <label className="space-y-2 lg:col-span-2">
          <span className="text-sm font-medium text-stone-800">
            Nome do restaurante
          </span>
          <input
            name="restaurantName"
            type="text"
            autoComplete="organization"
            placeholder="Ex.: Bistrô da Praça"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
          />
          <FieldError state={state} name="restaurantName" />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-800">
            Nome do administrador
          </span>
          <input
            name="adminName"
            type="text"
            autoComplete="name"
            placeholder="Nome completo"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
          />
          <FieldError state={state} name="adminName" />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-medium text-stone-800">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="admin@restaurante.com"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
          />
          <FieldError state={state} name="email" />
        </label>

        <label className="space-y-2 lg:col-span-2">
          <span className="text-sm font-medium text-stone-800">Senha</span>
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
          />
          <FieldError state={state} name="password" />
        </label>

        {state.message ? (
          <div
            className={`rounded-2xl px-4 py-3 text-sm lg:col-span-2 ${
              state.status === "success"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {state.message}
          </div>
        ) : null}

        <div className="lg:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pending ? "Cadastrando..." : "Criar restaurante e admin"}
          </button>
        </div>
      </form>
    </section>
  );
}

