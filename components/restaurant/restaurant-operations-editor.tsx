"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  saveRestaurantOperationsAction,
  saveRestaurantWaiterLoginAction,
} from "@/app/restaurante/operacao/actions";
import { initialRestaurantOperationsActionState } from "@/lib/restaurant/types";
import type {
  RestaurantOperationsActionState,
  RestaurantOperationsView,
} from "@/lib/restaurant/types";
import { mapOperationsViewToDraft } from "@/lib/restaurant/operations-utils";
import { createTempId } from "@/lib/restaurant/utils";

function Feedback({ state }: { state: RestaurantOperationsActionState }) {
  if (!state.message || state.status === "idle") {
    return null;
  }

  return (
    <div
      className={`rounded-2xl px-4 py-3 text-sm ${
        state.status === "success"
          ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border border-red-200 bg-red-50 text-red-800"
      }`}
    >
      {state.message}
    </div>
  );
}

export function RestaurantOperationsEditor({
  initialView,
}: {
  initialView: RestaurantOperationsView;
}) {
  const router = useRouter();
  const [operationsState, operationsAction, operationsPending] = useActionState(
    saveRestaurantOperationsAction,
    initialRestaurantOperationsActionState,
  );
  const [loginState, loginAction, loginPending] = useActionState(
    saveRestaurantWaiterLoginAction,
    initialRestaurantOperationsActionState,
  );
  const [draft, setDraft] = useState(() => mapOperationsViewToDraft(initialView));
  const [waiterLoginEmail, setWaiterLoginEmail] = useState(
    initialView.waiterLogin.email ?? "",
  );
  const [waiterLoginPassword, setWaiterLoginPassword] = useState("");

  useEffect(() => {
    setDraft(mapOperationsViewToDraft(initialView));
    setWaiterLoginEmail(initialView.waiterLogin.email ?? "");
    setWaiterLoginPassword("");
  }, [initialView]);

  useEffect(() => {
    if (operationsState.status === "success" || loginState.status === "success") {
      router.refresh();
    }
  }, [loginState.status, operationsState.status, router]);

  function addWaiter() {
    setDraft((current) => ({
      ...current,
      waiters: [
        ...current.waiters,
        {
          id: createTempId("waiter"),
          name: "",
        },
      ],
    }));
  }

  function removeWaiter(waiterId: string) {
    setDraft((current) => ({
      ...current,
      waiters: current.waiters.filter((waiter) => waiter.id !== waiterId),
      tables: current.tables.map((table) =>
        table.assignedWaiterId === waiterId
          ? { ...table, assignedWaiterId: null }
          : table,
      ),
    }));
  }

  function addTable() {
    setDraft((current) => ({
      ...current,
      tables: [
        ...current.tables,
        {
          id: createTempId("table"),
          tableNumber: "",
          assignedWaiterId: null,
        },
      ],
    }));
  }

  function removeTable(tableId: string) {
    setDraft((current) => ({
      ...current,
      tables: current.tables.filter((table) => table.id !== tableId),
    }));
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.12fr)_360px]">
      <div className="space-y-6">
        <form action={loginAction} className="glass-card rounded-[1.75rem] p-6">
          <input type="hidden" name="restaurantId" value={initialView.restaurantId} />

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                Login do garcom
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                Acesso operacional do salao
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                Cadastre um unico email e senha para o login GARCOM do restaurante.
                Depois do login, a pessoa escolhe qual garcom da lista ela representa.
              </p>
            </div>

            <button
              type="submit"
              disabled={loginPending}
              className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loginPending ? "Salvando..." : "Salvar login do garcom"}
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-stone-800">Email de login</span>
              <input
                name="email"
                type="email"
                value={waiterLoginEmail}
                onChange={(event) => setWaiterLoginEmail(event.target.value)}
                placeholder="garcom@restaurante.com"
                className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-stone-800">Senha</span>
              <input
                name="password"
                type="password"
                value={waiterLoginPassword}
                onChange={(event) => setWaiterLoginPassword(event.target.value)}
                placeholder="Minimo de 8 caracteres"
                className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
              />
            </label>
          </div>

          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-white/80 px-4 py-3 text-sm text-stone-700">
            Status atual:{" "}
            <strong>{initialView.waiterLogin.status === "ACTIVE" ? "Ativo" : "Nao configurado"}</strong>
            {initialView.waiterLogin.email ? (
              <>
                {" "}
                - <span className="font-medium">{initialView.waiterLogin.email}</span>
              </>
            ) : null}
          </div>

          <div className="mt-4">
            <Feedback state={loginState} />
          </div>
        </form>

        <form action={operationsAction} className="space-y-6">
          <input type="hidden" name="draft" value={JSON.stringify(draft)} />

          <section className="glass-card rounded-[1.75rem] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Garcons
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                  Equipe do restaurante
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                  Cadastre apenas os nomes que poderao ser escolhidos na tela do garcom.
                </p>
              </div>

              <button
                type="button"
                onClick={addWaiter}
                className="rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
              >
                Adicionar garcom
              </button>
            </div>

            <div className="mt-6 space-y-3">
              {draft.waiters.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-stone-50 px-4 py-6 text-sm text-stone-600">
                  Nenhum garcom cadastrado ainda.
                </div>
              ) : null}

              {draft.waiters.map((waiter, index) => (
                <div
                  key={waiter.id}
                  className="grid gap-3 rounded-2xl border border-[var(--border)] bg-white/85 p-4 md:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <label className="block space-y-2">
                    <span className="text-sm font-medium text-stone-800">
                      Garcom {index + 1}
                    </span>
                    <input
                      type="text"
                      value={waiter.name}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          waiters: current.waiters.map((entry) =>
                            entry.id === waiter.id
                              ? { ...entry, name: event.target.value }
                              : entry,
                          ),
                        }))
                      }
                      placeholder="Ex.: Joao"
                      className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                    />
                  </label>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => removeWaiter(waiter.id)}
                      className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900 transition hover:bg-red-100"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card rounded-[1.75rem] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Mesas
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                  Mapa inicial do salao
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
                  Informe o numero visivel da mesa e, se quiser, defina um garcom responsavel.
                </p>
              </div>

              <button
                type="button"
                onClick={addTable}
                className="rounded-2xl border border-[var(--border)] bg-white/90 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
              >
                Adicionar mesa
              </button>
            </div>

            <div className="mt-6 space-y-3">
              {draft.tables.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-stone-50 px-4 py-6 text-sm text-stone-600">
                  Nenhuma mesa cadastrada ainda.
                </div>
              ) : null}

              {draft.tables.map((table, index) => (
                <div
                  key={table.id}
                  className="grid gap-3 rounded-2xl border border-[var(--border)] bg-white/85 p-4 md:grid-cols-[180px_minmax(0,1fr)_auto]"
                >
                  <label className="block space-y-2">
                    <span className="text-sm font-medium text-stone-800">
                      Mesa {index + 1}
                    </span>
                    <input
                      type="text"
                      value={table.tableNumber}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          tables: current.tables.map((entry) =>
                            entry.id === table.id
                              ? { ...entry, tableNumber: event.target.value }
                              : entry,
                          ),
                        }))
                      }
                      placeholder="Ex.: 12"
                      className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                    />
                  </label>

                  <label className="block space-y-2">
                    <span className="text-sm font-medium text-stone-800">
                      Garcom responsavel
                    </span>
                    <select
                      value={table.assignedWaiterId ?? ""}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          tables: current.tables.map((entry) =>
                            entry.id === table.id
                              ? {
                                  ...entry,
                                  assignedWaiterId: event.target.value || null,
                                }
                              : entry,
                          ),
                        }))
                      }
                      className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
                    >
                      <option value="">Sem responsavel</option>
                      {draft.waiters.map((waiter) => (
                        <option key={waiter.id} value={waiter.id}>
                          {waiter.name || "Garcom sem nome"}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => removeTable(table.id)}
                      className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900 transition hover:bg-red-100"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={operationsPending}
                className="rounded-2xl bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {operationsPending ? "Salvando..." : "Salvar operacao"}
              </button>
            </div>

            <div className="mt-4">
              <Feedback state={operationsState} />
            </div>
          </section>
        </form>
      </div>

      <div className="space-y-6 xl:sticky xl:top-5 xl:self-start">
        <section className="glass-card rounded-[1.5rem] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Resumo rapido
          </p>

          <div className="mt-4 grid gap-3">
            <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4">
              <div className="text-sm font-medium text-stone-600">Garcons cadastrados</div>
              <div className="mt-2 text-3xl font-semibold text-stone-950">
                {draft.waiters.length}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4">
              <div className="text-sm font-medium text-stone-600">Mesas cadastradas</div>
              <div className="mt-2 text-3xl font-semibold text-stone-950">
                {draft.tables.length}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-4 text-sm leading-6 text-stone-600">
              O login GARCOM entra em <strong>/garcom</strong> e escolhe o garcom na
              lista antes de ver as mesas.
            </div>
          </div>
        </section>

        <section className="glass-card rounded-[1.5rem] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
            Acesso rapido
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/restaurante"
              className="rounded-2xl border border-[var(--border)] bg-white/85 px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
            >
              Voltar ao resumo
            </Link>
            <Link
              href="/garcom"
              className="rounded-2xl bg-stone-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
            >
              Ver tela do garcom
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
