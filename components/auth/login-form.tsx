"use client";

import { useActionState } from "react";

import { signInAction, type LoginActionState } from "@/lib/auth/actions";

const initialState: LoginActionState = {
  fieldErrors: {},
};

type LoginFormProps = {
  nextPath?: string;
};

export function LoginForm({ nextPath }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(signInAction, initialState);

  return (
    <div className="glass-card rounded-[2rem] p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-stone-950">Entrar</h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          Use um dos usuários seeded ou uma conta criada pelo bootstrap remoto.
        </p>
      </div>

      <form action={formAction} className="space-y-5">
        {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-stone-800">Email</span>
          <input
            name="email"
            type="email"
            placeholder="voce@empresa.com"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
          />
          {state.fieldErrors?.email ? (
            <span className="text-sm text-red-700">{state.fieldErrors.email[0]}</span>
          ) : null}
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-stone-800">Senha</span>
          <input
            name="password"
            type="password"
            placeholder="Sua senha"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
          />
          {state.fieldErrors?.password ? (
            <span className="text-sm text-red-700">
              {state.fieldErrors.password[0]}
            </span>
          ) : null}
        </label>

        {state.error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {state.error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-[var(--brand)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}

