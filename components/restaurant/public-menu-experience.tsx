"use client";

import { useEffect, useMemo, useState } from "react";

import type {
  PublicMenuItemView,
  PublicRestaurantMenuView,
  ServiceRequestType,
} from "@/lib/restaurant/types";
import { formatPriceInCents, getRestaurantTableStorageKey } from "@/lib/restaurant/utils";

type CartEntry = {
  itemId: string;
  name: string;
  description: string;
  imageUrl: string | null;
  priceCents: number;
  quantity: number;
};

type PendingAction = { kind: "ORDER" } | { kind: "SERVICE_REQUEST"; requestType: ServiceRequestType } | null;

type FeedbackState =
  | {
      kind: "success" | "error";
      message: string;
    }
  | null;

type StoredTableSession = {
  tableId: string;
  savedAt: number;
};

const PUBLIC_TABLE_SESSION_TTL_MS = 4 * 60 * 60 * 1000;

export function PublicMenuExperience({ view }: { view: PublicRestaurantMenuView }) {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [selectedItem, setSelectedItem] = useState<PublicMenuItemView | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [selectedTableId, setSelectedTableId] = useState<string>("");
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [submitting, setSubmitting] = useState(false);

  const tableStorageKey = useMemo(
    () => getRestaurantTableStorageKey(view.restaurantId),
    [view.restaurantId],
  );

  const subtotalCents = cart.reduce(
    (accumulator, item) => accumulator + item.priceCents * item.quantity,
    0,
  );
  const selectedTable = view.tables.find((table) => table.id === selectedTableId) ?? null;

  useEffect(() => {
    const rawSession = window.localStorage.getItem(tableStorageKey);

    if (!rawSession) {
      return;
    }

    let parsedSession: StoredTableSession | null = null;

    try {
      parsedSession = JSON.parse(rawSession) as StoredTableSession;
    } catch {
      window.localStorage.removeItem(tableStorageKey);
      return;
    }

    if (
      !parsedSession ||
      typeof parsedSession.tableId !== "string" ||
      typeof parsedSession.savedAt !== "number" ||
      Date.now() - parsedSession.savedAt > PUBLIC_TABLE_SESSION_TTL_MS
    ) {
      window.localStorage.removeItem(tableStorageKey);
      return;
    }

    const tableStillAvailable = view.tables.some(
      (table) => table.id === parsedSession.tableId,
    );

    if (!tableStillAvailable) {
      window.localStorage.removeItem(tableStorageKey);
      return;
    }

    void fetch(
      `/api/public/restaurants/${view.restaurantId}/table-session?tableId=${parsedSession.tableId}`,
      { cache: "no-store" },
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Falha ao validar a mesa armazenada.");
        }

        return response.json() as Promise<{ valid: boolean; hasOpenTab?: boolean }>;
      })
      .then((session) => {
        if (!session.valid || session.hasOpenTab === false) {
          window.localStorage.removeItem(tableStorageKey);
          setSelectedTableId("");
          return;
        }

        setSelectedTableId(parsedSession?.tableId ?? "");
      })
      .catch(() => {
        window.localStorage.removeItem(tableStorageKey);
      });
  }, [tableStorageKey, view.tables]);

  useEffect(() => {
    if (!feedback) {
      return;
    }

    const timeoutId = window.setTimeout(() => setFeedback(null), 3500);
    return () => window.clearTimeout(timeoutId);
  }, [feedback]);

  function openItem(item: PublicMenuItemView) {
    setSelectedItem(item);
    setSelectedQuantity(1);
  }

  function addSelectedItemToCart() {
    if (!selectedItem) {
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.itemId === selectedItem.id);

      if (existing) {
        return current.map((item) =>
          item.itemId === selectedItem.id
            ? { ...item, quantity: item.quantity + selectedQuantity }
            : item,
        );
      }

      return [
        ...current,
        {
          itemId: selectedItem.id,
          name: selectedItem.name,
          description: selectedItem.description,
          imageUrl: selectedItem.imageUrl,
          priceCents: selectedItem.priceCents,
          quantity: selectedQuantity,
        },
      ];
    });

    setSelectedItem(null);
    setSelectedQuantity(1);
    setCartOpen(true);
    setFeedback({
      kind: "success",
      message: `${selectedItem.name} foi adicionado a sacola.`,
    });
  }

  function updateCartQuantity(itemId: string, nextQuantity: number) {
    if (nextQuantity <= 0) {
      setCart((current) => current.filter((item) => item.itemId !== itemId));
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.itemId === itemId ? { ...item, quantity: nextQuantity } : item,
      ),
    );
  }

  function rememberTable(tableId: string) {
    setSelectedTableId(tableId);
    const session: StoredTableSession = {
      tableId,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(tableStorageKey, JSON.stringify(session));
  }

  function clearRememberedTable() {
    setSelectedTableId("");
    window.localStorage.removeItem(tableStorageKey);
  }

  async function postJson(url: string, body: unknown) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const payload = (await response.json().catch(() => null)) as
      | { message?: string; error?: string }
      | null;

    if (!response.ok) {
      throw new Error(payload?.error ?? "Nao foi possivel concluir a operacao.");
    }

    return payload;
  }

  async function runPendingAction(
    action: Exclude<PendingAction, null>,
    tableId: string,
  ) {
    if (!action) {
      return;
    }

    setSubmitting(true);

    try {
      if (action.kind === "ORDER") {
        const payload = await postJson(
          `/api/public/restaurants/${view.restaurantId}/order`,
          {
            restaurantId: view.restaurantId,
            tableId,
            items: cart.map((item) => ({
              menuItemId: item.itemId,
              quantity: item.quantity,
            })),
          },
        );

        setCart([]);
        setCartOpen(false);
        setFeedback({
          kind: "success",
          message:
            payload?.message ??
            `Pedido enviado para a mesa ${selectedTable?.tableNumber ?? ""}.`,
        });
      } else {
        const payload = await postJson(
          `/api/public/restaurants/${view.restaurantId}/service-request`,
          {
            restaurantId: view.restaurantId,
            tableId,
            type: action.requestType,
          },
        );

        setFeedback({
          kind: "success",
          message:
            payload?.message ??
            (action.requestType === "PEDIR_CONTA"
              ? "Sua solicitacao de conta foi enviada."
              : "Seu chamado foi enviado para o garcom."),
        });

        if (action.requestType === "PEDIR_CONTA") {
          clearRememberedTable();
        }
      }

      if (action.kind === "ORDER") {
        rememberTable(tableId);
      }
      setPendingAction(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Nao foi possivel concluir a operacao.";

      if (message.toLowerCase().includes("mesa")) {
        clearRememberedTable();
      }

      setFeedback({
        kind: "error",
        message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function startOrder() {
    if (cart.length === 0) {
      setFeedback({
        kind: "error",
        message: "Adicione ao menos um item na sacola antes de pedir.",
      });
      return;
    }

    if (view.tables.length === 0) {
      setFeedback({
        kind: "error",
        message: "Este restaurante ainda nao cadastrou mesas para receber pedidos.",
      });
      return;
    }

    if (selectedTableId) {
      const action = { kind: "ORDER" } as const;
      await runPendingAction(action, selectedTableId);
      return;
    }

    setPendingAction({ kind: "ORDER" });
  }

  async function startServiceRequest(requestType: ServiceRequestType) {
    if (view.tables.length === 0) {
      setFeedback({
        kind: "error",
        message: "Este restaurante ainda nao cadastrou mesas para receber solicitacoes.",
      });
      return;
    }

    if (selectedTableId) {
      const action = { kind: "SERVICE_REQUEST", requestType } as const;
      await runPendingAction(action, selectedTableId);
      return;
    }

    setPendingAction({ kind: "SERVICE_REQUEST", requestType });
  }

  const visibleCategories = view.categories.filter((category) => category.items.length > 0);

  return (
    <div
      className="min-h-screen px-4 py-6 sm:px-6 lg:px-8"
      style={{
        background: `
          radial-gradient(circle at top left, ${view.secondaryColor}99 0%, transparent 30%),
          radial-gradient(circle at top right, ${view.primaryColor}55 0%, transparent 28%),
          linear-gradient(180deg, ${view.primaryColor}30 0%, ${view.secondaryColor}66 52%, ${view.primaryColor}24 100%)
        `,
      }}
    >
      <div className="mx-auto max-w-7xl">
        <section
          className="overflow-hidden rounded-[1.75rem] border shadow-[0_24px_80px_rgba(41,24,17,0.12)]"
          style={{
            borderColor: `${view.primaryColor}33`,
            background: `
              radial-gradient(circle at top left, ${view.secondaryColor}88 0%, transparent 34%),
              radial-gradient(circle at top right, ${view.primaryColor}44 0%, transparent 28%),
              linear-gradient(180deg, ${view.secondaryColor}55 0%, ${view.primaryColor}1f 52%, ${view.secondaryColor}4f 100%)
            `,
          }}
        >
          <div
            className="relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
            }}
          >
            {view.coverImageUrl ? (
              <img
                src={view.coverImageUrl}
                alt={`Capa de ${view.restaurantName}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/25 to-black/10" />

            <div className="relative px-6 py-8 text-white sm:px-8 sm:py-10">
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                {view.restaurantName}
              </h1>
              {view.restaurantDescription ? (
                <p className="mt-4 max-w-2xl text-sm leading-7 text-white/85 sm:text-base">
                  {view.restaurantDescription}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => startServiceRequest("CHAMAR_GARCOM")}
                  className="rounded-2xl border border-white/40 bg-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Chamar garcom
                </button>
                <button
                  type="button"
                  onClick={() => startServiceRequest("PEDIR_CONTA")}
                  className="rounded-2xl border border-white/40 bg-black/25 px-4 py-3 text-sm font-semibold text-white transition hover:bg-black/35"
                >
                  Pedir conta
                </button>
                {selectedTable ? (
                  <div className="rounded-2xl border border-white/30 bg-white/10 px-4 py-3 text-sm text-white/90">
                    Mesa atual: {selectedTable.tableNumber}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {feedback ? (
              <div
                className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
                  feedback.kind === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {feedback.message}
              </div>
            ) : null}

            {visibleCategories.length > 0 ? (
              <div className="space-y-8">
                <div className="flex flex-wrap gap-2">
                  {visibleCategories.map((category) => (
                    <a
                      key={category.id}
                      href={`#categoria-${category.id}`}
                      className="rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-stone-800"
                      style={{
                        borderColor: `${view.primaryColor}40`,
                        backgroundColor: `${view.secondaryColor}66`,
                      }}
                    >
                      {category.name}
                    </a>
                  ))}
                </div>

                {visibleCategories.map((category) => (
                  <section key={category.id} id={`categoria-${category.id}`} className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-xl font-semibold text-stone-950">{category.name}</h2>
                      <div
                        className="h-2 flex-1 rounded-full opacity-70"
                        style={{
                          background: `linear-gradient(90deg, ${view.primaryColor}, ${view.secondaryColor})`,
                        }}
                      />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {category.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openItem(item)}
                          className="overflow-hidden rounded-[1.5rem] border text-left backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-[0_22px_50px_rgba(41,24,17,0.18)]"
                          style={{
                            borderColor: `${view.primaryColor}33`,
                            background: `linear-gradient(180deg, ${view.secondaryColor}80 0%, ${view.secondaryColor}4d 100%)`,
                          }}
                        >
                          <div className="aspect-[4/3] overflow-hidden bg-stone-200">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-sm font-medium text-stone-500">
                                Imagem do item
                              </div>
                            )}
                          </div>
                          <div className="space-y-3 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="text-lg font-semibold text-stone-950">{item.name}</h3>
                              <span
                                className="rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white"
                                style={{
                                  background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
                                }}
                              >
                                {item.priceLabel}
                              </span>
                            </div>
                            <p className="text-sm leading-6 text-stone-700">{item.description}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div
                className="rounded-[1.5rem] border border-dashed px-5 py-10 text-center text-sm leading-6 text-stone-700"
                style={{
                  borderColor: `${view.primaryColor}40`,
                  backgroundColor: `${view.secondaryColor}52`,
                }}
              >
                Este restaurante ainda nao publicou categorias e itens ativos.
              </div>
            )}
          </div>
        </section>
      </div>

      <button
        type="button"
        onClick={() => setCartOpen((current) => !current)}
        className="fixed bottom-6 right-6 z-30 rounded-full px-5 py-4 text-sm font-semibold text-white shadow-[0_24px_50px_rgba(41,24,17,0.28)] transition hover:scale-[1.02]"
        style={{
          background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
        }}
      >
        Sacola ({cart.reduce((accumulator, item) => accumulator + item.quantity, 0)})
      </button>

      {cartOpen ? (
        <div className="fixed inset-0 z-40 bg-black/35">
          <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white/96 p-6 shadow-2xl backdrop-blur-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
                  Sacola
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-stone-950">Seu pedido</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-full border border-[var(--border)] px-3 py-2 text-sm text-stone-700"
              >
                Fechar
              </button>
            </div>

            <div className="mt-6 flex-1 space-y-4 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-stone-50 px-4 py-8 text-sm leading-6 text-stone-600">
                  Sua sacola esta vazia.
                </div>
              ) : (
                cart.map((item) => (
                  <article
                    key={item.itemId}
                    className="rounded-2xl border border-[var(--border)] bg-white px-4 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-stone-950">{item.name}</h3>
                        <p className="mt-1 text-sm leading-6 text-stone-600">{item.description}</p>
                      </div>
                      <div className="text-sm font-semibold text-stone-950">
                        {formatPriceInCents(item.priceCents * item.quantity)}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.itemId, item.quantity - 1)}
                        className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm"
                      >
                        -
                      </button>
                      <span className="min-w-10 text-center text-sm font-semibold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.itemId, item.quantity + 1)}
                        className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm"
                      >
                        +
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>

            <div className="mt-6 space-y-4 border-t border-[var(--border)] pt-5">
              <div className="flex items-center justify-between text-sm text-stone-600">
                <span>Subtotal</span>
                <strong className="text-base text-stone-950">
                  {formatPriceInCents(subtotalCents)}
                </strong>
              </div>

              {selectedTable ? (
                <div className="rounded-2xl border border-[var(--border)] bg-stone-50 px-4 py-3 text-sm text-stone-700">
                  Mesa selecionada: <strong>{selectedTable.tableNumber}</strong>
                </div>
              ) : null}

              <button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={() => void startOrder()}
                className="w-full rounded-2xl px-4 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
                }}
              >
                {submitting && pendingAction?.kind === "ORDER" ? "Enviando..." : "Fazer pedido"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {selectedItem ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-[1.75rem] bg-white shadow-2xl">
            <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
              <div className="aspect-[4/3] bg-stone-200 md:aspect-auto">
                {selectedItem.imageUrl ? (
                  <img
                    src={selectedItem.imageUrl}
                    alt={selectedItem.name}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>

              <div className="space-y-5 p-6">
                <div>
                  <h2 className="text-2xl font-semibold text-stone-950">
                    {selectedItem.name}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-stone-600">
                    {selectedItem.description}
                  </p>
                </div>

                <div
                  className="inline-flex rounded-full px-4 py-2 text-sm font-semibold text-white"
                  style={{
                    background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
                  }}
                >
                  {selectedItem.priceLabel}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity((current) => Math.max(1, current - 1))}
                    className="rounded-xl border border-[var(--border)] px-4 py-3 text-sm"
                  >
                    -
                  </button>
                  <span className="min-w-12 text-center text-lg font-semibold text-stone-950">
                    {selectedQuantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity((current) => current + 1)}
                    className="rounded-xl border border-[var(--border)] px-4 py-3 text-sm"
                  >
                    +
                  </button>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-stone-800"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={addSelectedItemToCart}
                    className="rounded-2xl px-4 py-3 text-sm font-semibold text-white"
                    style={{
                      background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
                    }}
                  >
                    Confirmar item
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {pendingAction ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-[1.75rem] bg-white p-6 shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-deep)]">
              Confirmar mesa
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-950">Em qual mesa voce esta?</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              A mesa fica salva neste navegador para os proximos pedidos e chamadas.
            </p>

            <label className="mt-5 block space-y-2">
              <span className="text-sm font-medium text-stone-800">Mesa</span>
              <select
                value={selectedTableId}
                onChange={(event) => setSelectedTableId(event.target.value)}
                className="w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/15"
              >
                <option value="">Selecione a sua mesa</option>
                {view.tables.map((table) => (
                  <option key={table.id} value={table.id}>
                    Mesa {table.tableNumber}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold text-stone-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!selectedTableId || submitting}
                onClick={() => pendingAction && void runPendingAction(pendingAction, selectedTableId)}
                className="rounded-2xl px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  background: `linear-gradient(135deg, ${view.primaryColor} 0%, ${view.secondaryColor} 100%)`,
                }}
              >
                {submitting ? "Enviando..." : "Confirmar mesa"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
